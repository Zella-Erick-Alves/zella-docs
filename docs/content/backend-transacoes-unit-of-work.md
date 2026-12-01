---
id: backend-transacoes-unit-of-work
title: Camada Transacional, Unit of Work e Outbox
section: backend
order: 7
summary: Documentação fiel ao código e ao ADR-ARQ-2026-11-UOW-01 sobre SmartZ.TransactionAbstractions, EfCoreTransactionExecutor, TransactionBehavior, Unit of Work implícito, concorrência e Outbox.
tags:
  - transacoes
  - unit-of-work
  - transaction-behavior
  - outbox
  - ef-core
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md
    symbol: ADR-ARQ-2026-11-UOW-01
    note: Decisão aprovada de não criar IUnitOfWork e manter SmartZ.TransactionAbstractions como projeto-leaf
  - path: API/SmartZ.TransactionAbstractions/Transactions/ITransactionExecutor.cs
    symbol: ITransactionExecutor
    note: Contrato neutro de execução transacional (zero dependências EF/HTTP)
  - path: API/SmartZ.Data/Transaction/EfCoreTransactionExecutor.cs
    symbol: EfCoreTransactionExecutor
    note: Implementação root/participant sobre SmartZDbContext scoped
  - path: API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs
    symbol: TransactionBehavior
    note: Orquestração de transação, auditoria Transacao/Sessao e PostCommitNotificationQueue
related:
  - backend-smartz-mediator-pipeline
  - backend-minimal-apis-catalogo
  - arquitetura-central-escalation
  - integracoes-catalogo-externo
---

## Decisão arquitetural: `ADR-ARQ-2026-11-UOW-01` (Unit of Work)

Em **05/11/2026**, o ZELLA aprovou o **`ADR-ARQ-2026-11-UOW-01`** estabelecendo o modelo transacional real do sistema:

1. **Não criar `IUnitOfWork`:** o `SmartZDbContext` scoped já é a unidade de persistência do EF Core (ChangeTracker, `SaveChangesAsync`, `AuditLogInterceptor` e provider). Criar `IUnitOfWork` duplicaria responsabilidade sem ganho real.
2. **Manter `SmartZ.TransactionAbstractions` como projeto-leaf:** na arquitetura atual, `SmartZ.Application` referencia `SmartZ.Data`, enquanto `SmartZ.Data` referencia `SmartZ.Domain`, `SmartZ.Mediator` e `SmartZ.TransactionAbstractions` (sem referenciar `Application`). Manter `ITransactionExecutor`, `ITransactionScope` e `TransactionExecutionContext` em um projeto neutro evita ciclo `Data ↔ Application` e evita acoplar `SmartZ.Mediator` a contratos específicos do SmartZ.
3. **Repositories não são donos do `DbContext`:** podem chamar `SaveChangesAsync` (que dentro de uma transação root são gravações intermediárias reversíveis), mas **não** expõem `BeginTransactionAsync` no contrato genérico `IRepository<TEntity>` e nunca descartam o `SmartZDbContext`.

## Responsabilidade de cada camada

| Camada / Componente | Projeto | Papel real no código |
| --- | --- | --- |
| `TransactionExecutionContextMiddleware` | `SmartZ.API` | Popula identidade, `ExecutionOrigin.Http`, `SessionId`, `CorrelationId` e `TraceId`. |
| `TransactionBehavior` | `SmartZ.Application` | Intercepta apenas `ITransactionalCommand` (**523 commands**). Queries e commands não marcados executam sem abrir transação explícita. |
| `ITransactionExecutor` / `EfCoreTransactionExecutor` | `SmartZ.TransactionAbstractions` / `SmartZ.Data` | Abre a transação física root no `SmartZDbContext` scoped (ou participa de uma transação já aberta em nested dispatch) e garante `CommitAsync` ou `RollbackAsync` sem mascarar a exceção primária. |
| `EfCoreTransactionScope` | `SmartZ.Data` | Máquina de estados thread-safe (`Active`, `Committing`, `Committed`, `RollingBack`, `RolledBack`, `ParticipantActive`, `ParticipantClosed`). Impede que um scope participante dê commit ou rollback na transação root. |
| `PostCommitNotificationQueue` | `SmartZ.Application` | Enfileira notificações em memória para despacho **somente após `CommitAsync` bem-sucedido**. |

## Fluxo de Commit, Rollback e Falhas

```mermaid
sequenceDiagram
  participant TB as TransactionBehavior
  participant EX as EfCoreTransactionExecutor
  participant DB as SmartZDbContext (SQL)
  participant H as Command Handler
  participant Q as PostCommitNotificationQueue
  TB->>Q: BeginRootTransaction()
  TB->>EX: ExecuteAsync(options, op, ct)
  EX->>DB: BeginTransactionAsync(isolationLevel)
  EX->>H: next() → Repositories SaveChangesAsync
  alt Sem inconsistências e response != null
    TB->>DB: Atualiza Transacao = Concluida
    TB->>EX: scope.CommitAsync(ct)
    EX->>DB: COMMIT
    TB->>Q: CompleteRootTransaction(true) → Despacha notificações
  else Inconsistência no INotificador ou Exceção
    TB->>EX: scope.RollbackAsync(ct)
    EX->>DB: ROLLBACK + ChangeTracker.Clear()
    TB->>Q: CompleteRootTransaction(false) → Descarta fila
    TB->>DB: Atualiza Transacao = Cancelada/FalhaExecucao (se antes do commit)
  end
```

### Limites reais de atomicidade (o que NÃO é revertido)

- **Chamadas HTTP externas, envio de e-mail SMTP ou mensagens WhatsApp** disparadas sincronamente dentro de um handler **não são revertidas** por rollback SQL.
- **Exceção durante `CommitAsync`:** `TransactionBehavior` registra warning e **não sobrescreve** o status operacional da `Transacao`, pois o commit pode ter persistido no banco mesmo com falha de rede no retorno.
- **Nested dispatch:** `SmartZ.Mediator` compartilha o mesmo escopo DI; chamadas aninhadas devem ser **estritamente sequenciais** (`DbContext` não é thread-safe) e não possuem savepoints automáticos.

## Concorrência, Isolation Levels e Transações Especializadas

- **Isolation Levels suportados em `TransactionOptions`:** `null` (padrão do banco / `ReadCommitted`) ou `IsolationLevel.Serializable` (ativado automaticamente quando o command implementa `ISerializableTransactionalCommand`).
- **ExecutionStrategy com Retry:** `EfCoreTransactionExecutor` recusa explicitamente estratégias EF Core com `RetriesOnFailure == true` para evitar replay silencioso de operações não idempotentes. Quando retry resiliente é necessário, usa-se `ResilientTransactionExtensions.ExecuteSerializableTransactionAsync` (que limpa o `ChangeTracker` entre tentativas).
- **Concorrência otimista:** `TransactionBehavior` detecta `DbUpdateConcurrencyException`, loga as chaves afetadas e repropaga para conversão em `409 Conflict`.
- **Transações especializadas fora do `TransactionBehavior`:** permanecem em contratos próprios para fluxos críticos — `SqlImportacaoExecucaoGuard`, `AgendamentoRepository` (`Serializable`), `RecalculoEtanolRepository` (`Serializable`), `CancelamentoVagaoRepository`, `CancelamentoFaturamentoVagaoRepository` e `DashboardLayoutRepository`.

## Outbox e consistência eventual (4 fluxos confirmados)

O ZELLA **não** aplica Outbox globalmente a todas as integrações, mas implementa **4 fluxos reais de Transactional Outbox** para garantir entrega confiável após commit SQL:

| Fluxo Outbox | Entidade / Tabela | Workers responsáveis | Destino |
| --- | --- | --- | --- |
| Mensageria e Escalation | `OutboxMensagem` | `OutboxMensageriaWorker` + `DisparoMensageriaWorker` | E-mail (SMTP), WhatsApp (Blip), InApp |
| Faturamento SAP Rodoviário | `DispararEventoOutbox` | `ProcessarOutboxFaturamentoSapWorker` | Node-RED / SAP |
| Faturamento SAP Ferroviário | `DispararEventoOutbox` | `ProcessarOutboxFaturamentoFerroviarioSapWorker` + `ReconciliacaoFaturamentoSapFerroviarioWorker` | Node-RED / SAP Ferroviário |
| Rumo Logística | `DispararEventoOutbox` | `EnvioRumoOutboxWorker` | API Rumo |
