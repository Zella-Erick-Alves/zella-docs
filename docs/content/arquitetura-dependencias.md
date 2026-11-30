---
id: arquitetura-dependencias
title: Mapa de Dependências entre Projetos
section: arquitetura
order: 2
summary: Grafo verificado de referências ProjectReference na solution SmartZ.sln, explicação da exceção Application -> Data e projetos auxiliares.
tags:
  - dependencias
  - csproj
  - uow
  - arquitetura
status: verified
audience: internal
sources:
  - path: API/SmartZ.sln
    note: Lista completa dos 15 projetos na solution
  - path: API/SmartZ.Application/SmartZ.Application.csproj
    note: Mantém ProjectReference para SmartZ.Data
  - path: API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs
    note: Único consumidor direto remanescente de SmartZDbContext na Application
  - path: docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md
    symbol: ADR-ARQ-2026-11-UOW-01
    note: Decisão aprovada mantendo SmartZ.TransactionAbstractions como folha e sem IUnitOfWork
related:
  - arquitetura-visao-geral
  - backend-domain-data
---

## Grafo Real de Referências (`ProjectReference`)

O diagrama abaixo reflete exatamente as tags `<ProjectReference>` extraídas dos arquivos `.csproj` em `API/` (commit `8bb9533a6dc`).

```mermaid Grafo de Dependências entre Projetos .NET 10
flowchart TD
  AppHost["SmartZ.AppHost (Aspire)"] --> API["SmartZ.API"]
  API --> Application["SmartZ.Application"]
  API --> Data["SmartZ.Data"]
  API --> Domain["SmartZ.Domain"]
  API --> Mediator["SmartZ.Mediator"]
  API --> SqlMig["SmartZ.SqlServer.Migrations"]
  API --> OraMig["SmartZ.Oracle.Migrations"]
  API --> SvcDef["SmartZ.ServiceDefaults"]

  Application --> Domain
  Application -. "Exceção ADR UoW (TransactionBehavior)" .-> Data
  Application --> Mediator
  Application --> TxAbs["SmartZ.TransactionAbstractions"]

  Data --> Domain
  Data --> Mediator
  Data --> TxAbs

  Domain --> Mediator
  SqlMig --> Data
  OraMig --> Data
```

## Projetos Folha (Zero Dependências Internas)

| Projeto | Dependências Internas | Papel Arquitetural |
|---|---|---|
| `SmartZ.Mediator` | Nenhuma | Dispatch CQRS in-process (`IRequest`, `ICommand`, `IQuery`, `IPipelineBehavior`, `INotification`). |
| `SmartZ.TransactionAbstractions` | Nenhuma | Contratos puros (`ITransactionExecutor`, `ITransactionScope`, `TransactionOptions`, `TransactionExecutionContext`). Mantido separado para impedir ciclo `Data <-> Application`. |
| `SmartZ.ServiceDefaults` | Nenhuma | OpenTelemetry, resiliência Polly e `/health` + `/alive`. |

## A Exceção `SmartZ.Application -> SmartZ.Data`

Conforme `ADR-ARQ-2026-11-UOW-01` (aprovado em `2026-11-05`) e `docs/architecture/data-and-persistence.md`:

- A migração arquitetural removeu quase todos os usos diretos de `SmartZDbContext` dentro da camada `Application`, reduzindo o acoplamento a **1 único arquivo**: `API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs`.
- `TransactionBehavior` ainda precisa coordenar `dbContext.TransacaoAuditoriaAtual` e a entidade de auditoria `Transacao` vinculada à `Sessao` (bloqueado para migração final pela pendência de `ADR-PROP-TX-04`).
- Portanto, a referência `SmartZ.Application -> SmartZ.Data` continua vigente e monitorada pelos testes em `SmartZ.ArchitectureTests`.

## Outros Desvios Legados Registrados

1. **`SmartZ.Domain -> SmartZ.Mediator`:** mantida para notificações de domínio (`INotification`).
2. **Endpoints legados com acesso direto a repositórios (`docs/architecture/backend.md`):** `IA/ChatEndpoints`, `Balanca/OrdemPesagemFerroviariaEndpoints` e `Configuracao/AutenticacaoEndpoints`.
3. **Handlers na camada API:** alguns handlers/contratos específicos (ex.: `DashboardLayout`) residem em `SmartZ.API` e são escaneados separadamente sem duplicar behaviors.
4. **Contratos legados expondo `IDbContextTransaction`:** 3 contratos legados de Etanol/Cancelamento.
