---
id: arquitetura-visao-geral
title: Visão Geral da Arquitetura
section: arquitetura
order: 1
summary: Contexto do sistema ZELLA, containers principais, responsabilidades por camada e fluxo ponta a ponta entre WEB, API, Application, Domain e Data.
tags:
  - arquitetura
  - c4
  - containers
  - dotnet
  - angular
status: verified
audience: internal
sources:
  - path: docs/architecture/backend.md
    note: Camadas backend, grafo real e desvios documentados
  - path: docs/architecture/frontend.md
    note: Bootstrap Angular 21 e camadas frontend
  - path: API/SmartZ.sln
    note: 15 projetos da solution backend
  - path: API/SmartZ.API/Program.cs
    note: Composição de middlewares, endpoints, hubs e workers
related:
  - arquitetura-dependencias
  - backend-smartz-api
  - frontend-arquitetura-angular
---

## Contexto do Sistema (C4 Simplificado)

O **ZELLA** atende operações industriais e logísticas (agendamento de cargas, controle de pátio, balança rodoviária e ferroviária, checklists, processos de etanol/grãos/açúcar/bagaço/levedura/transbordo, digital twin, relatórios e autoatendimento).

```mermaid Contexto do Sistema ZELLA (C4)
flowchart LR
  User["Operadores / Gestores / Transportadoras"] -->|"HTTPS / Cookie JWT + SignalR"| WEB["ZELLA WEB (Angular 21)"]
  Driver["Motoristas (Autoatendimento)"] -->|"Link Blip / WhatsApp"| WEB
  WEB -->|"REST JSON / Problem Details / SignalR"| API["SmartZ.API (.NET 10)"]
  API -->|"EF Core / Dapper"| DB[("SQL Server (Padrão) / Oracle")]
  API -->|"HTTP + Polly / Outbox"| SAP["SAP / Node-RED / Talend"]
  API -->|"HTTP / Outbox"| RUMO["Rumo / Conecta / ZIO / Balanças"]
  API -->|"Zeus.Net"| SEFAZ["SEFAZ (NF-e / CT-e)"]
  API -->|"HMAC Tickets / HTTP"| ZECA["ZECA AI / OCR (ZELLA-AI)"]
  API -->|"SMTP / Blip HTTP"| MSG["E-mail / WhatsApp (Mensageria)"]
```

## Containers e Responsabilidades

| Container / Camada | Tecnologia | Responsabilidade Real |
|---|---|---|
| **ZELLA WEB** (`WEB/`) | Angular `21.2.25` zoneless, PrimeNG 21, Transloco, SignalR | Interface SPA com 11 módulos funcionais, autenticação via cookie `HttpOnly`, temas claro/escuro/alto contraste e 4 idiomas (`pt`, `en`, `es`, `fr`). |
| **SmartZ.API** (`API/SmartZ.API`) | ASP.NET Core `.NET 10`, Minimal APIs, SignalR, Hangfire (condicional) | Fronteira HTTP (198 arquivos de endpoints em 14 módulos), autenticação JWT/Cookie/Autoatendimento, rate limiting, OpenAPI/Scalar (Dev), 4 hubs SignalR e 15+3 workers. |
| **SmartZ.Application** | `.NET 10`, `SmartZ.Mediator`, FluentValidation, AutoMapper | Casos de uso CQRS em 15 áreas funcionais e pipeline transversal (`Tracing -> Logging -> Validation -> Transaction`). |
| **SmartZ.Domain** | `.NET 10`, EF Core abstractions, FluentValidation | Entidades de domínio (26 categorias), 144 arquivos com enums, Value Objects, exceções de domínio, interfaces e `SharedResources.*.resx`. |
| **SmartZ.Data** | `.NET 10`, EF Core `10.0.7`, Dapper, Polly | `SmartZDbContext` (parcial em 6 arquivos), 254 repositórios, 234 mappings, `AuditLogInterceptor`, `EfCoreTransactionExecutor` e tabelas Outbox. |
| **SmartZ.ServiceDefaults** | `.NET 10`, OpenTelemetry, Polly | Telemetria OTLP (Logs, Metrics, Traces), resiliência HTTP padrão, Service Discovery e `/health` + `/alive`. |
| **SmartZ.AppHost** | `.NET Aspire 13.5.4` | Orquestração local de desenvolvimento (`smartz-api` + `smartz-frontend`). |

## Fluxo Principal de Execução (WEB → API → Application → Data)

```mermaid Fluxo de Requisição Ponta a Ponta
sequenceDiagram
  participant W as ZELLA WEB (Angular 21)
  participant P as Pipeline HTTP (SmartZ.API)
  participant E as Minimal API (EndpointBase)
  participant M as SmartZ.Mediator
  participant B as Behaviors (Tracing/Log/Val/Tx)
  participant H as Command/Query Handler
  participant D as SmartZ.Data (EF Core / SQL)

  W->>P: HTTP Request (withCredentials + Accept-Language)
  P->>P: CorrelationId -> Localization -> ExceptionHandler -> Auth/RBAC
  P->>E: Route Match + RequireClaimPermission
  E->>M: Send(Command / Query, CancellationToken)
  M->>B: Tracing -> Logging -> Validation -> Transaction
  B->>H: Handle(request, ct)
  H->>D: Repositories / SmartZDbContext
  D-->>H: Entidades / Persistência
  B-->>M: Commit ou Rollback (se ITransactionalCommand)
  M-->>E: Resultado / INotificador
  E-->>W: 2xx { dados, notificacoes } ou RFC 9457 Problem Details
```

## Arquitetura Atual vs. Propostas Pendentes

Para evitar confusão entre o estado atual e planos futuros:

- **Implementado e vigente:** `SmartZ.Mediator` exclusivo, Minimal APIs com `EndpointBase`, RFC 9457 Problem Details, `SmartZDbContext` + `ITransactionExecutor` sem `IUnitOfWork` (`ADR-ARQ-2026-11-UOW-01`), deploy IIS via GitHub Actions.
- **Migração parcial / em aberto:** `ADR-PROP-TX-04` (contexto de execução para auditoria em background), remoção de 3 endpoints legados que ainda acessam repositórios diretamente (`ChatEndpoints`, `OrdemPesagemFerroviariaEndpoints`, `AutenticacaoEndpoints`) e validação runtime de Oracle.
- **Propostas não aprovadas:** `ADR-PROP-ARQ-CQRS-CONTRACTS` (nomenclatura geral de contratos CQRS), `backend-strategy.md` e `frontend-dinamica.md`.
