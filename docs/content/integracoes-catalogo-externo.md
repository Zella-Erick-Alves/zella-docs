---
id: integracoes-catalogo-externo
title: Catálogo Completo de Integrações Externas
section: integracoes
order: 4
summary: Inventário auditado de todas as 17 integrações externas reais do ZELLA (SAP/Node-RED, Rumo, São Martinho, BemBrasil, Blip, SMTP, ZECA, OCR, DataValid, SEFAZ, Conecta, ZIO, Balança/IoT, Talend, Logs, Esri e Entra ID).
tags:
  - integracoes
  - sap
  - rumo
  - blip
  - zeca
  - resiliencia
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: API/SmartZ.API/Configuration/DependencyInjectionConfig.cs
    symbol: ResolveDependencies
    note: Registro de todos os HttpClients tipados, nomeados e adapters externos
  - path: API/SmartZ.API/Configuration/ExternalApiHttpClientsConfig.cs
    symbol: AddExternalApiHttpClients
    note: Registro dinâmico da seção Integracao:* com BearerLoginAuthHandler e Polly StandardResilienceHandler
  - path: API/SmartZ.API/Extensions/BackgroundServicesExtensions.cs
    symbol: AddBackgroundServices
    note: Registro dos workers de Outbox, reconciliação e mensageria
related:
  - integracoes-workers
  - integracoes-ia-zeca-ocr-autoatendimento
  - backend-transacoes-unit-of-work
  - devops-ambientes-web-e-api
---

## Visão geral do ecossistema externo

A auditoria direta de `DependencyInjectionConfig.cs`, `ExternalApiHttpClientsConfig.cs`, `SmartZ.API/Services/Integracao/`, `SmartZ.Data/External/`, `SmartZ.Data/HttpRequests/` e `WEB/src/environments/` confirmou **17 integrações externas reais** (excluindo comunicação interna WEB ↔ API):

- **10** com estado `ACTIVE_IN_CODE`
- **6** com estado `CONDITIONALLY_ENABLED`
- **1** com estado `IMPLEMENTED_NOT_CONFIRMED_ACTIVE` (SEFAZ NF-e/CT-e)

> [!TIP]
> Para pesquisar, filtrar por categoria/sentido/estado e inspecionar configurações e módulos dependentes de cada integração, acesse o catálogo interativo em `/integracoes/catalogo`.

## Arquitetura de comunicação e resiliência

```mermaid
flowchart LR
  subgraph Sync["Chamada Síncrona (HttpClientFactory)"]
    H["Handler CQRS"] --> HC["Typed/Named HttpClient + CorrelationIdPropagationHandler"]
    HC --> P["Polly StandardResilienceHandler (apenas Integracao:*)"]
    P --> EXT1["APIs Externas (BemBrasil, São Martinho, ZECA, OCR, DataValid, Balança)"]
  end
  subgraph Async["Entrega Assíncrona (Transactional Outbox)"]
    H2["Command Transacional"] --> DB[("OutboxMensagem / DispararEventoOutbox")]
    DB --> W["Background Workers (SAP, Rumo, Mensageria/Blip/SMTP)"]
    W --> EXT2["SAP/Node-RED, Rumo, Blip WhatsApp, SMTP"]
  end
```

### Estratégias de resiliência realmente implementadas

- **Polly (`AddStandardResilienceHandler`):** aplicado em `ExternalApiHttpClientsConfig.cs` aos clientes dinâmicos da seção `Integracao:*` (`BemBrasil`, `saomartinho`): attempt timeout `15s`, total timeout `45s`, circuit breaker `50%` (mín. 10 reqs, abertura `60s`), e `3` retries exponenciais (`2s`) — com **retry explicitamente desativado para `saomartinho`**.
- **Remoção intencional de `ResilienceHandler`:** `ZecaProxy` (timeout 5 min) e `DocumentOcrClient` (`InfiniteTimeSpan`) removem o `ResilienceHandler` padrão para suportar streaming/uploads longos controlados via `CancellationToken`.
- **Anti-SSRF e segurança HTTP:** `SmartZ.Mensageria.WhatsApp` (Blip), `Tolflux`, `Tulha`, `ZecaProxy` e `DocumentOcrClient` configuram `AllowAutoRedirect = false`; a Mensageria valida destinos com `ProviderEndpointPolicy`.
- **Observabilidade transversal:** `CorrelationIdPropagationHandler` é adicionado globalmente em `ConfigureHttpClientDefaults`, propagando `X-Correlation-ID` para todas as chamadas outbound.

## Matriz completa das 17 integrações externas

| Integração | Categoria | Sentido | Módulo Proprietário | Estado | Resiliência / Mecanismo |
| --- | --- | --- | --- | --- | --- |
| **SAP Faturamento (Node-RED)** | `HTTP_REST` | `BIDIRECTIONAL` | Integracao / Processos | `ACTIVE_IN_CODE` | Outbox (`DispararEventoOutbox`) + Worker de reconciliação |
| **Rumo Logística** | `HTTP_REST` | `OUTBOUND` | Integracao / Transbordo | `ACTIVE_IN_CODE` | Outbox (`EnvioRumoOutboxWorker`) + OAuth2 Client Credentials |
| **São Martinho (Frota)** | `HTTP_REST` | `OUTBOUND` | Integracao / Frota | `CONDITIONALLY_ENABLED` | `BearerLoginAuthHandler` + Circuit Breaker (sem retry) |
| **BemBrasil (ExternalApi)** | `HTTP_REST` | `BIDIRECTIONAL` | Integracao | `CONDITIONALLY_ENABLED` | `StandardResilienceHandler` (3 retries + Circuit Breaker) |
| **Blip / WhatsApp** | `HTTP_REST` | `BIDIRECTIONAL` | Configuracao / IA | `ACTIVE_IN_CODE` | Outbox Mensageria + Timeout 20s + `ProviderEndpointPolicy` + RateLimit 30/min |
| **SMTP Corporativo** | `SMTP` | `OUTBOUND` | Configuracao / Segurança | `ACTIVE_IN_CODE` | Outbox Mensageria + `NotificacaoEscalationEmailWorker` (1 min) |
| **ZECA IA & Access Tickets** | `HTTP_REST` | `BIDIRECTIONAL` | IA | `ACTIVE_IN_CODE` | Access Tickets efêmeros + `ZecaMaintenanceCache` |
| **Document OCR** | `HTTP_REST` | `OUTBOUND` | Documentos | `CONDITIONALLY_ENABLED` | `DocumentOcrOptions` (presente em Staging) + `CancellationToken` |
| **DataValid (Serpro)** | `HTTP_REST` | `OUTBOUND` | Integracao / Frota | `CONDITIONALLY_ENABLED` | OAuth2 Client Credentials via `DataValidClient` |
| **SEFAZ (NF-e / CT-e)** | `SOAP` | `OUTBOUND` | Integracao / Documentos | `IMPLEMENTED_NOT_CONFIRMED_ACTIVE` | `SefazNfeClient` / `SefazCteClient` (sem Polly explícito) |
| **Conecta Checklist** | `HTTP_REST` | `BIDIRECTIONAL` | Processos (Checklists) | `ACTIVE_IN_CODE` | Timeout 2 min + 3 workers de validação/reconciliação/reenvio |
| **ZIO (Telemetria IoT)** | `HTTP_REST` | `BIDIRECTIONAL` | Integracao / Dashboards | `ACTIVE_IN_CODE` | `ZioRepository` via `ZIO:Url` |
| **Balança, Tolflux, Tulha, Monitor & Impressora** | `DEVICE` | `BIDIRECTIONAL` | Balanca / Processos | `ACTIVE_IN_CODE` | Timeouts 5s–15s + `AllowAutoRedirect=false` |
| **Talend Contratos** | `WEBHOOK` | `INBOUND` | Integracao / Logistica | `ACTIVE_IN_CODE` | Minimal API `/api/v1/Talend/Contratos` + JWT + FluentValidation |
| **SmartZLogClient** | `HTTP_REST` | `OUTBOUND` | Observability | `CONDITIONALLY_ENABLED` | Envio para `LogsSmartz:Url` |
| **Esri ArcGIS Maps** | `SDK` | `OUTBOUND` | WEB (Logística) | `ACTIVE_IN_CODE` | SDK client-side via `WEB:esriApiKey` |
| **Microsoft Entra ID (SSO)** | `SDK` | `BIDIRECTIONAL` | Segurança / Autenticação | `CONDITIONALLY_ENABLED` | OAuth 2.0 / OIDC via `WEB:entra.*` |

## Vínculo com Modularização e Central de Escalation

- A tela **Central de Integrações** (`/configuracao/central-integracoes`, submenu [Modularização](/docs/arquitetura-modularizacao-sistema)) e as flags de [Funcionalidades por Estabelecimento](/docs/arquitetura-funcionalidades-estabelecimento) controlam quais integrações estão habilitadas em cada unidade operacional.
- A [Central de Escalation](/docs/arquitetura-central-escalation) depende diretamente das integrações **SMTP Corporativo** e **Blip / WhatsApp** via Outbox de Mensageria.
