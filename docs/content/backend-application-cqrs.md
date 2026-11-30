---
id: backend-application-cqrs
title: SmartZ.Application e CQRS
section: backend
order: 2
summary: Mediator customizado SmartZ.Mediator, cadeia de 4 Pipeline Behaviors, catálogo de módulos CQRS e estado atual do ADR-PROP-ARQ-CQRS-CONTRACTS.
tags:
  - cqrs
  - application
  - mediator
  - fluentvalidation
  - transactions
status: verified
audience: internal
sources:
  - path: API/SmartZ.Mediator/DependencyInjection/ServiceCollectionExtensions.cs
    symbol: AddMediator
    note: Implementação própria do mediator in-process (sem MediatR)
  - path: API/SmartZ.Application/DependencyInjection.cs
    symbol: AddApplication
    note: Registro da ordem exata dos 4 Pipeline Behaviors (linhas 70-76)
  - path: API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs
    symbol: TransactionBehavior
    note: Orquestração transacional, auditoria Transacao e IPostCommitNotificationQueue
  - path: docs/architecture/proposals/ADR-PROP-ARQ-CQRS-CONTRACTS.md
    symbol: ADR-PROP-ARQ-CQRS-CONTRACTS
    note: Proposta ainda NÃO APROVADA sobre nomenclatura geral de contratos CQRS
related:
  - backend-smartz-api
  - backend-domain-data
  - engenharia-governanca-sdd-agents
---

## `SmartZ.Mediator` (Sem MediatR)

O ZELLA implementa seu próprio mediator in-process em `API/SmartZ.Mediator/` (dependendo apenas de `Microsoft.Extensions.DependencyInjection.Abstractions`):

- **Contratos:** `IRequest<TResponse>`, `ICommand<TResponse>`, `IQuery<TResponse>`, `IRequestHandler<,>`, `ICommandHandler<,>`, `IQueryHandler<,>`, `INotification`, `INotificationHandler<>`, `IPipelineBehavior<,>`, `IMediator`.
- **Regra normativa (`.agents/rules/workspace-rules.md`):** o uso de `MediatR` ou outro mediator externo é proibido.

## Pipeline de Execução CQRS (`AddApplication`, linhas 70–76)

```mermaid Fluxo de Execução de Command e Query no SmartZ.Mediator
sequenceDiagram
  participant Ep as Endpoint (SmartZ.API)
  participant Med as SmartZ.Mediator
  participant Tr as 1. TracingBehavior
  participant Log as 2. LoggingBehavior
  participant Val as 3. ValidationBehavior
  participant Tx as 4. TransactionBehavior
  participant Hnd as Command / Query Handler

  Ep->>Med: Send(request, ct)
  Med->>Tr: Inicia Activity ("SmartZ.Mediator")
  Tr->>Log: Push LogContext + Stopwatch
  Log->>Val: Executa IValidator<TRequest> (FluentValidation)
  alt Erro de validação
    Val-->>Ep: ValidationException -> 400 Problem Details (localizado)
  else Válido
    Val->>Tx: Verifica se implementa ITransactionalCommand
    alt Command Transacional
      Tx->>Tx: Abre ITransactionExecutor + cria Transacao auditoria
      Tx->>Hnd: Handle(command, ct)
      alt !notificador.PossuiInconsistencias && response != null
        Tx->>Tx: Commit + flush IPostCommitNotificationQueue
      else Inconsistência ou Exceção
        Tx->>Tx: Rollback + marca Transacao Cancelada/FalhaExecucao
      end
    else Query ou Command não transacional
      Tx->>Hnd: Handle(request, ct)
    end
    Hnd-->>Ep: Resultado / INotificador
  end
```

### Detalhes de cada Behavior

1. **`TracingBehavior<,>`:** cria `Activity` em `ActivitySource("SmartZ.Mediator")` com tags `cqrs.request_type`, `cqrs.request_name` e `cqrs.execution_id`.
2. **`LoggingBehavior<,>`:** mede latência, enriquece `LogContext` do Serilog e classifica falhas (`Validation`, `Concurrency`, `Persistence`, `Integration`, `Timeout`, `Canceled`, `Unexpected`).
3. **`ValidationBehavior<,>`:** executa validadores FluentValidation, traduz mensagens via `IStringLocalizer<SharedResources>` e lança `ValidationException`.
4. **`TransactionBehavior<,>`:** ativa somente para `ITransactionalCommand` (com `IsolationLevel.Serializable` quando implementa `ISerializableTransactionalCommand`). Garante envio de notificações pós-commit (`IPostCommitNotificationQueue` e SignalR de importações) somente após commit efetivo.

## Inventário dos 15 Módulos em `SmartZ.Application/Features/`

| Módulo | Arquivos `.cs` | Commands | Queries | Handlers | Validators |
|---|---:|---:|---:|---:|---:|
| `Logistica` | 948 | 147 | 224 | 371 | 98 |
| `Configuracao` | 845 | 145 | 168 | 308 | 107 |
| `Frota` | 505 | 78 | 116 | 193 | 68 |
| `Processos` | 495 | 97 | 100 | 189 | 63 |
| `Organizacao` | 253 | 38 | 58 | 98 | 34 |
| `Balanca` | 202 | 35 | 53 | 89 | 17 |
| `Integracao` | 179 | 33 | 30 | 63 | 9 |
| `Gestao` | 126 | 12 | 33 | 40 | 16 |
| `Checklists` | 96 | 17 | 17 | 34 | 15 |
| `Relatorios` | 82 | 5 | 30 | 35 | 2 |
| `IA` | 79 | 22 | 11 | 33 | 1 |
| `Documentos` | 72 | 10 | 14 | 25 | 10 |
| `Importacoes` *(SQL Server only)* | 51 | 1 | 4 | 1 | 0 |
| `Formularios` | 39 | 6 | 8 | 14 | 6 |
| `Observability` | 3 | 0 | 1 | 1 | 0 |

## Estado do ADR de Contratos CQRS (`ADR-PROP-ARQ-CQRS-CONTRACTS`)

> **Atenção — Proposta NÃO Aprovada:** o documento `docs/architecture/proposals/ADR-PROP-ARQ-CQRS-CONTRACTS.md` (de `2026-11-17`) permanece em estado **Proposto — não aprovado**. Embora `.agents/rules/workspace-rules.md` (v2.0.0) já tenha migrado contratos HTTP versionados para `SmartZ.API/Contracts/V1` e `Contracts/V2` e proibido novas pastas `DTOs` ou sufixos `DTO`, a convenção formal de contratos CQRS (`*Command`/`*Query`/`*Result`/`*Request`/`*Response`) ainda aguarda decisão do responsável técnico. Consulte o [Catálogo de ADRs](/engenharia/decisoes).
