---
id: integracoes-workers
title: Integrações Externas, Mensageria e Workers
section: integracoes
order: 1
summary: Inventário de clientes HTTP/integrações ativas (SAP, Rumo, Conecta, SEFAZ, ZECA/OCR, Blip/SMTP), componentes inativos e 15+3 BackgroundServices/Hangfire.
tags:
  - integracoes
  - workers
  - outbox
  - hangfire
  - sap
  - rumo
  - zeca
status: verified
audience: internal
sources:
  - path: API/SmartZ.API/Configuration/ExternalApiHttpClientsConfig.cs
    note: Registro dinâmico de HttpClients (Integracao:*) com BearerLoginAuthHandler e Polly
  - path: API/SmartZ.API/Extensions/BackgroundServicesExtensions.cs
    note: Registro incondicional dos 15 BackgroundServices ativos
  - path: API/SmartZ.API/Configuration/ImportacoesHangfireConfig.cs
    note: Configuração condicional do Hangfire (SQL Server + Importacoes:Hangfire:Habilitado)
  - path: docs/architecture/integrations.md
    note: Fronteira Endpoint -> Mediator -> Handler -> Client / Repository
related:
  - backend-domain-data
  - observabilidade-monitoramento
---

## Princípio de Fronteira (`docs/architecture/integrations.md`)

As integrações seguem o fluxo `Endpoint -> SmartZ.Mediator -> Handler -> Client / Repository`. Clientes (`*Client`) encapsulam transporte, autenticação técnica, serialização e mapeamento de protocolo, sem acessar `DbContext` ou regras de domínio. Todas as chamadas HTTP registradas via `HttpClientFactory` propagam `X-Correlation-ID` por meio de `CorrelationIdPropagationHandler`.

## Catálogo de Integrações Ativas (Registradas em DI)

| Integração | Clientes / Serviços | Tecnologia & Resiliência |
|---|---|---|
| **APIs Externas Configuráveis (`Integracao:*`)** | `ExternalHttpServiceFactory` (`BemBrasil`, `saomartinho`) | `HttpClient` + `BearerLoginAuthHandler` + Polly `StandardResilienceHandler` (15s tentativa / 45s total, 3 retries exponenciais — sem retry para `saomartinho`, circuit breaker 50%/10 req/60s) |
| **SAP & Node-RED** | `OrdemPesagemIntegracaoSapClient`, `NodeRedFaturamentoSapClient`, `SaomartinhoCadastroFrotaClient` | HTTP + tabelas Outbox de faturamento SAP rodoviário e ferroviário |
| **Logística, Ferrovia & Automação** | `RumoIntegracaoClient`, `TolfluxClient`, `TulhaClient`, `MonitorAutomacaoClient` (timeout 5s), `ZioRepository`, `TicketPrinterClient` | HTTP / Outbox `DispararEventoOutbox` (Rumo) |
| **Checklists Conecta** | `ExternalConectaChecklistClient` + `ClientCredentialsTokenClient` | OAuth2 Client Credentials (`ExtApi:BaseUrl`, timeout 2m), gate na Central de Integrações |
| **Fiscal (SEFAZ) & Validação** | `SefazNfeClient`, `SefazCteClient`, `DataValidClient` | `Zeus.Net.NFe.NFCe` / `Zeus.Net.CTe` e HTTP |
| **ZECA AI & OCR Documental** | `ZecaChatClient` (3m), `ZecaAccessTicketClient` (15s, HMAC-SHA256), `ZecaProxy` (5m), `DocumentOcrClient` | Tickets efêmeros ≤5 min (`ADR-2026-10`), iframe `postMessage` bridge e gateway OCR (`DocumentOcr:Enabled`) |
| **Mensageria (E-mail & WhatsApp)** | `SmtpMessageTransport`, `BlipWhatsAppMessageTransport`, `EmailDeliveryClient`, `WhatsAppSender`, `MessageDispatcher` | SMTP + HTTP Blip + Outbox/Inbox `OutboxMensagem` |
| **Active Directory** | `AutenticadorDominio` | `System.DirectoryServices.AccountManagement` |

> **Componente inativo (não registrado em DI):** `API/SmartZ.Data/External/Messaging/SMSSender.cs` é um stub que lança `NotImplementedException`.

## Workers e Processamentos Assíncronos

### 15 BackgroundServices Ativos (`BackgroundServicesExtensions.cs`)

| Domínio | Workers Registrados |
|---|---|
| **Mensageria (4)** | `OutboxMensageriaWorker`, `DisparoMensageriaWorker`, `MensageriaBacklogMetricsWorker`, `RetencaoMensageriaWorker` |
| **Integrações SAP / Rumo / São Martinho (5)** | `EnvioRumoOutboxWorker`, `ProcessarOutboxFaturamentoSapWorker`, `ProcessarOutboxFaturamentoFerroviarioSapWorker`, `ReconciliacaoFaturamentoSapFerroviarioWorker`, `ProcessarCadastroFrotaSaomartinhoWorker` |
| **Checklists (3)** | `ValidacaoChecklistWorker`, `ReconciliacaoChecklistVagaoWorker`, `ReenvioChecklistVagaoWorker` |
| **Logística / Escalation / Segurança (3)** | `AgendamentoNoShowWorker`, `NotificacaoEscalationEmailWorker`, `AvisoExpiracaoSenhaWorker` (intervalo 6h) |

### Workers Condicionais (Hangfire — `ImportacoesHangfireConfig.cs`)

Ativados **somente** quando `Importacoes:Hangfire:Habilitado == true` **e** `TipoBanco == "sqlserver"` (desabilitado por padrão em `appsettings`):

- `HangfireServer` (schema `HangFireImportacoes`, fila `"importacoes"`, `WorkerCount = 1`, dashboard em `/hangfire-importacoes`)
- `ImportacoesReconciliador`
- `UsuariosImportacaoArquivoRetencao`

### Workers Inativos no Repositório (Zero `AddHostedService`)

`ActiveUsersCollector.cs`, `BusinessMetricsCollector.cs` e `ServerMetricsCollector.cs` em `API/SmartZ.API/Observability/Collectors/` herdam `BackgroundService`, mas **não** estão registrados no container de DI.

## Fluxo de Mensageria Outbox e Disparo

```mermaid Fluxo Assíncrono de Mensageria (Outbox -> Disparo)
sequenceDiagram
  participant Handler as Command Handler
  participant DB as SQL Server (OutboxMensagem)
  participant OutW as OutboxMensageriaWorker
  participant DispW as DisparoMensageriaWorker
  participant Ext as SMTP / Blip WhatsApp

  Handler->>DB: Grava entidade + OutboxMensagem na mesma transação SQL
  OutW->>DB: Polling de mensagens pendentes (lock/status)
  OutW->>DB: Enfileira entregas elegíveis por canal
  DispW->>DB: Lê entregas pendentes
  DispW->>Ext: Envia E-mail (SMTP) ou WhatsApp (Blip HTTP)
  Ext-->>DispW: Status de entrega / erro
  DispW->>DB: Atualiza status, tentativas e métricas ("SmartZ.Mensageria")
```
