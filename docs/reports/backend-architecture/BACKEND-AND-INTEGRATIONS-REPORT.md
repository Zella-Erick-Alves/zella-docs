# Relatório Técnico — Minimal APIs, SmartZ.Mediator, Transações e Integrações Externas

- **Data da análise:** 01/12/2026
- **Commit ZELLA analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2` (branch `stg`)

## 1. Minimal APIs

- **1.430 operações HTTP** distribuídas em **199 arquivos** sob `API/SmartZ.API/Endpoints/` (14 módulos em `EndpointsConfig.cs` / `EndpointModuleExtensions.cs`).
- **0 Controllers MVC** (`Controllers/CodigoExecucao.cs` é apenas utilitário).
- Padrão `EndpointBase` (`TypedResults`, `EndpointEnvelope<T>`, `ApiExceptionHandler` RFC 7807 `ProblemDetails`) e `RequireClaimPermission`.
- Binding atual usa Commands diretamente em grande parte dos endpoints; `ADR-PROP-ARQ-CQRS-CONTRACTS` permanece `PROPOSED`.

## 2. SmartZ.Mediator

- Biblioteca interna própria em `API/SmartZ.Mediator` (sem MediatR).
- **633 Commands**, **867 Queries**, **1.499 Handlers**, **523 Commands transacionais** (`ITransactionalCommand`).
- Ordem real dos **4 Pipeline Behaviors** (`DependencyInjection.cs`): `TracingBehavior` → `LoggingBehavior` → `ValidationBehavior` → `TransactionBehavior`.

## 3. Camada Transacional e Unit of Work

- **`ADR-ARQ-2026-11-UOW-01` (Accepted):** decidiu **não criar `IUnitOfWork`** (`SmartZDbContext` scoped já é a UoW) e manter `SmartZ.TransactionAbstractions` como projeto-leaf para evitar ciclo `Data ↔ Application`.
- `EfCoreTransactionExecutor` + `EfCoreTransactionScope` (root vs participant scopes), `PostCommitNotificationQueue` e recusa explícita de `ExecutionStrategy` com retry.
- **4 fluxos reais de Transactional Outbox:** Mensageria/Escalation (`OutboxMensagem`), Faturamento SAP Rodoviário, Faturamento SAP Ferroviário e Rumo Logística (`DispararEventoOutbox`).

## 4. Integrações Externas

- **17 integrações externas reais** catalogadas e **17/17 mapeadas (`MAPPED`)**:
  - **10 `ACTIVE_IN_CODE`:** SAP/Node-RED, Rumo, Blip/WhatsApp, SMTP, ZECA IA, Conecta Checklist, ZIO, Balança/Tolflux/Tulha/Monitor/TicketPrinter, Talend Contratos, Esri ArcGIS.
  - **6 `CONDITIONALLY_ENABLED`:** São Martinho Frota, BemBrasil, Document OCR, DataValid Serpro, SmartZLogClient, Microsoft Entra ID SSO.
  - **1 `IMPLEMENTED_NOT_CONFIRMED_ACTIVE`:** SEFAZ NF-e/CT-e.

## Artefatos criados

- Páginas Markdown: `arquitetura-interceptors-guards-middlewares.md`, `backend-minimal-apis-catalogo.md`, `backend-smartz-mediator-pipeline.md`, `backend-transacoes-unit-of-work.md`, `integracoes-catalogo-externo.md`.
- Catálogos JSON: `docs/generated/api/*.json` e `docs/generated/integrations/*.json`.
- Interface interativa: `/integracoes/catalogo`.
- Scripts: `docs:api:scan`, `docs:architecture:validate`, `docs:integrations:scan`, `docs:integrations:validate`.
