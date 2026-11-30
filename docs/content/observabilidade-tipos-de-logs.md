---
id: observabilidade-tipos-de-logs
title: Tipos de Logs, Auditoria CRUD e Central de Monitoramento
section: observabilidade
order: 2
summary: Classificação completa das 4 categorias de logs do ZELLA (Técnicos Serilog, Auditoria CRUD, Operacionais e Integração/Mensageria), sanitização RegistroLogSanitizer e as 13 abas da Central de Monitoramento.
tags:
  - logs
  - auditoria
  - serilog
  - monitoramento
  - sanitizacao
status: verified
audience: internal
sources:
  - path: WEB/src/app/features/configuracao/monitoramento/monitoramento.component.ts
    symbol: MonitoramentoComponent
    note: Central unificada em /configuracao/monitoramento com 13 abas de logs
  - path: API/SmartZ.Data/Interceptors/AuditLogInterceptor.cs
    symbol: AuditLogInterceptor
    note: Auditoria CRUD automática e 9 entidades excluídas de recursão
  - path: API/SmartZ.Domain/Models/Seguranca/Log/RegistroLogSanitizer.cs
    symbol: RegistroLogSanitizer
    note: Redação automática de senhas, tokens, CPF, CNPJ, e-mail e connection strings
  - path: API/SmartZ.API/Endpoints/Observability/MonitoramentoEndpoints.cs
    note: Endpoints /api/v1/monitoramento/tecnico com separação MonitoramentoStackTrace:Consultar
  - path: API/SmartZ.Application/Common/Behaviors/LoggingBehavior.cs
    symbol: LoggingBehavior
    note: Enriquecimento CqrsRequestType, CqrsRequestName, CqrsExecutionId e classificação de falhas
related:
  - observabilidade-monitoramento
  - seguranca-claims-permissoes
  - arquitetura-configuracoes-ambientes
---

## 1. As 4 Categorias de Logs do ZELLA

O ZELLA separa explicitamente seus logs em **4 categorias distintas** (com tabelas, permissões e propósitos próprios):

| Categoria | Tabelas / Destinos | Propósito | Origem / Gravador |
|---|---|---|---|
| **1. Logs Técnicos (Aplicação)** | `SMARTZ.Logs` (`Error`+ apenas) e Console (`stdout`/`stderr`) | Diagnóstico de runtime, latência HTTP, falhas CQRS e exceções não tratadas | Serilog (`UseSerilogRequestLogging`, `LoggingBehavior`, `ApiExceptionHandler`) |
| **2. Auditoria CRUD** | `RegistroLog` (vinculado a `Transacao` e `Sessao`) | Histórico automático antes/depois (`DadosAntes`, `DadosDepois`, `Alteracoes`) de entidades de domínio e `IdentityUser` | `AuditLogInterceptor` (`SaveChangesInterceptor`) + `RegistroLogSanitizer` |
| **3. Logs Operacionais** | `LogOrdemPesagem`, `LogComandoAutonomo`, `LogChecklistAgendamento`, `SMARTZ.LogChecklistVagao`, `LogTAA` | Trilhas de domínio: eventos/cálculos da balança, comandos IoT/autônomos com justificativa, checklists e totens TAA | Handlers CQRS e serviços de domínio (excluídos do `AuditLogInterceptor`) |
| **4. Logs de Integração & Mensageria** | `SolicitacaoFaturamentoSapTentativa`, `EnvioFaturamentoSapPorOv`, `TentativaFiscalFerroviaria`, `DispararEventoOutbox` (Rumo / São Martinho), `LogIntegracao` + `DadosLogIntegracao`, `SMARTZ.LogDisparo` | Tentativas HTTP, retries de outbox, erros sanitizados, conciliação SAP e disparos/replays de E-mail/WhatsApp/InApp | Workers de integração, processadores Outbox e `DisparoMensageriaWorker` |

## 2. Auditoria CRUD (`AuditLogInterceptor`) e Sanitização (`RegistroLogSanitizer`)

### O que o `AuditLogInterceptor` Grava e o que Exclui

- **Auditado automaticamente:** `Added`, `Modified` e `Deleted` em `Entity` e `Usuario`; em `IdentityUser`, audita **apenas `Modified`** sobre uma allowlist (`Email`, `UserName`, `LockoutEnabled`, `LockoutEnd`, `AccessFailedCount`) + flag booleana `SenhaAlterada` quando `PasswordHash` muda (nunca grava o hash).
- **9 entidades excluídas** (para evitar recursão e ruído): `RegistroLog`, `Transacao`, `Sessao`, `LogOrdemPesagem`, `LogChecklistVagao`, `LogChecklistAgendamento`, `LogComandoAutonomo`, `LogIntegracao` e `DadosLogIntegracao`.

### Regras de Sanitização (`RegistroLogSanitizer`)

Aplicado tanto em `AuditLogInterceptor` quanto nos endpoints de logs técnicos e SAP:

- **Em JSON (`SanitizarJson`):** substitui por `"[REDACTED]"` chaves como `password`, `passwordhash`, `senha`, `token`, `accesstoken`, `refreshtoken`, `authorization`, `bearer`, `cookie`, `apikey`, `clientsecret`, `privatekey`, `connectionstring`, `cpf`, `cnpj`, `rg`, `email`, `telefone`, `celular` e qualquer chave terminada em `password`, `token`, `apikey`, `secret` ou `connectionstring`.
- **Em texto livre (`SanitizarTexto`):** redige `Bearer <token>`, pares `chave=valor` sensíveis, e-mails (`[REDACTED_EMAIL]`) e CPF/CNPJ (`[REDACTED_DOCUMENT]`).

## 3. Logs Técnicos Serilog (`SMARTZ.Logs`) e Separação de Stack Trace

- **Sink SQL Server (`SMARTZ.Logs`):** persiste apenas nível **`Error` e `Fatal`** (`restrictedToMinimumLevel: Error`), com colunas extras `Controller`, `Action`, `UsuarioId`, `UsuarioIp`, `RequestPath` e `CorrelationId` (indexado por `IX_Logs_CorrelationId_TimeStamp` e `IX_Logs_TimeStamp_Id`).
- **Modelo de correlação:** `CorrelationId` (header `X-Correlation-ID` propagado a `HttpClient` externos e `SMARTZ.Logs`), `RequestId` (`TraceIdentifier`), `TraceId` (W3C `Activity` + `ProblemDetails.Extensions["traceId"]`) e `CqrsExecutionId` (`Guid` por chamada no `LoggingBehavior`).
- **Proteção de Stack Trace:**
  - `GET /api/v1/monitoramento/tecnico/logs/{id}` (exige `MonitoramentoTecnicoGlobal:Consultar`) retorna apenas resumo e primeira linha da exceção sanitizada (**sem stack trace completo**).
  - `GET /api/v1/monitoramento/tecnico/logs/{id}/stacktrace` exige a claim exata adicional **`MonitoramentoStackTrace:Consultar`**.

## 4. Central de Monitoramento (`/configuracao/monitoramento`) — 13 Abas

As rotas legadas `/configuracao/seguranca/logs/*` redirecionam automaticamente para `/configuracao/monitoramento?aba=...` (protegida por `monitoramentoCentralGuard`). Além das 13 abas abaixo, os logs de disparos de mensageria (`SMARTZ.LogDisparo`) ficam em `/configuracao/integracao/mensageria/.../mensagens`.

| Aba (`?aba=`) | Conteúdo | Claim / Toggle Exigido | Endpoint API |
|---|---|---|---|
| `geral` | Auditoria CRUD (`RegistroLog`) com diff JSON e exportação Excel | `RegistroLog:Listar\|Consultar` ou `SmartzAdm` | `POST /api/v1/RegistroLog/pesquisa` |
| `ordem-pesagem` | Logs de `OrdemPesagem` com diff antes/depois | `LogOrdemPesagem:Consultar` ou `SmartzAdm` | `POST /api/v1/LogOrdemPesagem/pesquisa` |
| `checklist` | Logs de Checklist Agendamento + Checklist Vagão | `conecta-checklist` + claim de checklist/vagão | `POST /api/v1/LogChecklistAgendamento/pesquisa`, `GET /api/v1/checklist-vagao/logs` |
| `comando-autonomo` | Comandos IoT/autônomos, motivo e justificativa | `LogComandoAutonomo:Consultar` ou `SmartzAdm` | `POST /api/v1/LogComandoAutonomo/pesquisa` |
| `rumo` | Outbox de integração Rumo | `rumo-transbordo` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/Rumo/logs/` |
| `sap-faturamento` | Tentativas de faturamento SAP rodoviário (máx. 90 dias) | `sap-faturamento` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/Sap/Faturamento/logs/` |
| `sap-faturamento-multiplas-ovs` | Envios SAP por Ordem de Venda (OV) e conciliação | `sap-faturamento-multiplas-ovs` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/Sap/Faturamento/logs/ordens-venda/` |
| `sap-ferroviario` | Tentativas fiscais ferroviárias SAP | `sap-faturamento-ferroviario-proprio` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/Sap/FaturamentoFerroviarioProprio/logs/` |
| `saomartinho-frota` | Outbox cadastros de frota São Martinho | `saomartinho-cadastros-frota` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/SaomartinhoCadastrosFrota/logs/` |
| `sap-parceiros` | Upserts de parceiros SAP (`LogIntegracao`) | `sap-entidades` + `RegistroLog:Consultar` + `SmartzAdm` | `GET /api/v1/Integracao/ParceirosSAP/logs` |
| `tolflux` | Visão filtrada de `SMARTZ.Logs` para `"Tolflux"` | `tolflux-automacao` + `MonitoramentoTecnicoGlobal:Consultar` | `GET /api/v1/monitoramento/tecnico/integracoes/tolflux/logs` |
| `tecnico` | KPIs por nível, busca por `correlationId` e stack trace sob demanda | `MonitoramentoTecnicoGlobal:Consultar` (+ `MonitoramentoStackTrace:Consultar`) | `GET /api/v1/monitoramento/tecnico/logs*` |
