---
id: backend-smartz-mediator-pipeline
title: SmartZ.Mediator, Pipeline Behaviors e Exemplos CQRS
section: backend
order: 6
summary: Análise profunda da biblioteca interna SmartZ.Mediator, registro DI, ordem exata dos 4 Pipeline Behaviors, 5 exemplos reais de Commands/Queries e guia prático de implementação CQRS.
tags:
  - smartz-mediator
  - cqrs
  - pipeline-behaviors
  - fluentvalidation
  - opentelemetry
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: API/SmartZ.Mediator/Core/Mediator.cs
    symbol: Mediator
    note: Implementação própria de IMediator (Send e Publish) com cache de wrappers
  - path: API/SmartZ.Mediator/Core/RequestHandlerWrapper.cs
    symbol: RequestHandlerWrapper
    note: Montagem reversa da cadeia de IPipelineBehavior e invocação do handler
  - path: API/SmartZ.Mediator/DependencyInjection/ServiceCollectionExtensions.cs
    symbol: AddMediator
    note: Scanning por reflection e registro Transient de IMediator, handlers e behaviors
  - path: API/SmartZ.Application/DependencyInjection.cs
    symbol: AddApplication
    note: Ordem exata de registro dos 4 behaviors (Tracing → Logging → Validation → Transaction)
related:
  - backend-minimal-apis-catalogo
  - backend-transacoes-unit-of-work
  - backend-cqrs-conceito-e-pratica
  - observabilidade-monitoramento
---

## O que é o `SmartZ.Mediator`

O **ZELLA não utiliza MediatR de terceiros**: ele possui uma **biblioteca interna própria** em `API/SmartZ.Mediator` com zero dependências externas além de `Microsoft.Extensions.DependencyInjection.Abstractions`.

- **Separação conceitual:** **CQRS** é o padrão arquitetural que separa leitura (`IQuery<TResponse>`) de escrita (`ICommand` / `ICommand<TResponse>`); o **`SmartZ.Mediator`** é o mecanismo leve de despacho em memória que desacopla os endpoints Minimal API dos handlers e compõe comportamentos transversais (`IPipelineBehavior<TRequest, TResponse>`).
- **Escala atual auditada:** **633 Commands**, **867 Queries**, **1.499 Handlers** e **523 Commands transacionais** (`ITransactionalCommand`).

## Implementação real e ciclo de vida no DI

1. **Contratos (`SmartZ.Mediator/Abstractions/`):** `IMediator` (`Send<TResponse>`, `Send`, `Publish`), `IRequest<TResponse>`, `IRequest`, `ICommand<TResponse>`, `ICommand`, `IQuery<TResponse>`, `IRequestHandler<,>`, `ICommandHandler<,>`, `IQueryHandler<,>`, `INotification`, `INotificationHandler<>` e `IPipelineBehavior<,>`.
2. **Descoberta e Lifetime (`ServiceCollectionExtensions.cs`):** `AddMediator(...)` escaneia os assemblies (`SmartZ.Application` e `SmartZ.API`), registrando `IMediator`, todos os handlers e todos os `IPipelineBehavior<,>` como **Transient** (resolvidos a partir do `IServiceProvider` do escopo HTTP/Worker atual).
3. **Cache e composição (`RequestHandlerWrapper.cs`):** `RequestHandlerWrapperCache` evita reflection repetida por request. Para cada chamada, o wrapper obtém `GetServices<IPipelineBehavior<TRequest, TResponse>>()`, inverte a sequência com `.Reverse()` e encadeia delegates até `handler.Handle(request, cancellationToken)`.

## Fluxo de despacho e ordem real dos 4 Behaviors

Extraído diretamente de `API/SmartZ.Application/DependencyInjection.cs` (linhas 70–76):

```mermaid
sequenceDiagram
  participant EP as Endpoint Minimal API
  participant M as SmartZ.Mediator
  participant B1 as 1. TracingBehavior
  participant B2 as 2. LoggingBehavior
  participant B3 as 3. ValidationBehavior
  participant B4 as 4. TransactionBehavior
  participant H as Command/Query Handler
  EP->>M: Send(request, ct)
  M->>B1: StartActivity("CQRS ...")
  B1->>B2: LogContext + Stopwatch
  B2->>B3: FluentValidation (paralelo)
  alt Validação falhou
    B3-->>EP: ValidationException → 400 ProblemDetails
  else Válido
    B3->>B4: Verifica ITransactionalCommand
    B4->>H: Handle(request, ct)
    H-->>B4: Response / INotificador
    B4-->>B2: Commit ou Rollback + PostCommitQueue
    B2-->>B1: Log Completed (ms)
    B1-->>EP: Status Ok → EndpointEnvelope<T>
  end
```

### Detalhamento de cada Behavior

| Ordem | Behavior | Quando executa | Curto-circuito / Falha |
| --- | --- | --- | --- |
| 1 | `TracingBehavior` | Todas as Queries e Commands | Cria `Activity` na `ActivitySource("SmartZ.Mediator")`; em exceção marca `ActivityStatusCode.Error` e `exception.type`. |
| 2 | `LoggingBehavior` | Todas as Queries e Commands | Empurra `CqrsRequestType`, `CqrsRequestName` e `CqrsExecutionId` no Serilog; classifica falhas (`Canceled`, `Timeout`, `Integration`, `Validation`, `Concurrency`, `Persistence`, `Unexpected`) e evita log duplicado de stack trace quando há boundary terminal (`Http`, `Hangfire`, `HostedWorker`). |
| 3 | `ValidationBehavior` | Requests que possuam `IValidator<TRequest>` | Roda validadores FluentValidation com `Task.WhenAll`, traduz mensagens via `IStringLocalizer<SharedResources>` e lança `ValidationException` antes de tocar no banco. |
| 4 | `TransactionBehavior` | Somente `ITransactionalCommand` | Queries e Commands não marcados passam direto (`await next()`). Para transacionais, valida sessão, abre `ITransactionExecutor`, gerencia `Transacao`, faz commit/rollback e despacha `IPostCommitNotificationQueue`. |

## 5 Exemplos reais de Commands e Queries no ZELLA

| Categoria | Request | Endpoint | Validator / Transação |
| --- | --- | --- | --- |
| **1. Query simples** | `ObterEscalationPorIdQuery` | `GET /api/v1/Escalation/{id}` (`EscalationsEndpoints.cs`) | Sem transação, leitura direta. |
| **2. Query paginada** | `ObterTodosEscalationsQuery` | `GET /api/v1/Escalation/` (`EscalationsEndpoints.cs`) | Paginação via `EndpointBase.Paginacao(...)` + `PagedList<T>`. |
| **3. Command simples (leitura/estado)** | `ObterFuncionalidadesEstabelecimentoQuery` / `CancelarEscalationCommand` | `POST /api/v1/EscalationWorkflow/.../cancelamento` (`EscalationWorkflowEndpoints.cs`) | Valida domínio em `InstanciaEscalation.Cancelar(...)`. |
| **4. Command com FluentValidation** | `CriarRegraEscalationCommand` + `CriarRegraEscalationCommandValidator` | `POST /api/v1/EscalationWorkflow/.../regras` | Validado em `ValidationBehavior` antes do handler. |
| **5. Command transacional** | `AtualizarFuncionalidadesEstabelecimentoCommand` / `SolicitarImportacaoCommand` | `PUT /api/v1/FuncionalidadesEstabelecimento/{id}/lote` | Implementa `ITransactionalCommand`; commit/rollback gerido por `TransactionBehavior` + pós-commit. |

## Como implementar um novo caso de uso CQRS

1. Crie a pasta da operação em `API/SmartZ.Application/Features/<Modulo>/<Recurso>/(Commands|Queries)/<Operacao>/`.
2. Defina o Request implementando `IQuery<TResponse>`, `ICommand<TResponse>` ou `ICommand` (adicione `ITransactionalCommand` se houver escrita com múltiplos saves ou auditoria transacional; use `ISerializableTransactionalCommand` apenas quando isolamento `Serializable` for estritamente necessário).
3. Implemente o `Handler` (`IQueryHandler<,>` ou `ICommandHandler<,>`) propagando `CancellationToken` em todas as chamadas assíncronas.
4. Crie um `AbstractValidator<TRequest>` quando houver regras de entrada — o `AddValidatorsFromAssembly` registra-o automaticamente.
5. Registre a rota na Minimal API correspondente com `RequireClaimPermission` e retorno via `EndpointBase`.
6. Crie testes unitários em `API/Tests/SmartZ.UnitTests/` cobrindo sucesso, validação e falhas de domínio.
