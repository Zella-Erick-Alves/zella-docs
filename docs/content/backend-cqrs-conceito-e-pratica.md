---
id: backend-cqrs-conceito-e-pratica
title: CQRS na Teoria e na Prática da ZELLA
section: backend
order: 4
summary: Introdução conceitual a CQRS (benefícios, trade-offs e mitos), exemplos reais de Command e Query no ZELLA, diferenciação de Results/Requests/Responses e Unit of Work.
tags:
  - cqrs
  - commands
  - queries
  - mediator
  - unit-of-work
status: verified
audience: internal
sources:
  - path: API/SmartZ.Application/Features/Balanca/Associacoes/Commands/AssociarEmLote/AssociarEmLoteCommand.cs
    symbol: AssociarEmLoteCommand
    note: Exemplo real de Command transacional (ICommand<bool>, ITransactionalCommand)
  - path: API/SmartZ.Application/Features/Balanca/Associacoes/Commands/AssociarEmLote/AssociarEmLoteCommandHandler.cs
    symbol: AssociarEmLoteCommandHandler
    note: Handler focado de escrita
  - path: API/SmartZ.Application/Features/Balanca/Associacoes/Commands/AssociarEmLote/AssociarEmLoteCommandValidator.cs
    symbol: AssociarEmLoteCommandValidator
    note: Validação FluentValidation executada pelo ValidationBehavior
  - path: docs/architecture/proposals/ADR-PROP-ARQ-CQRS-CONTRACTS.md
    symbol: ADR-PROP-ARQ-CQRS-CONTRACTS
    note: Proposta ainda NÃO APROVADA sobre nomenclatura geral de contratos
  - path: docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md
    symbol: ADR-ARQ-2026-11-UOW-01
    note: Decisão aprovada sobre Unit of Work sem IUnitOfWork
related:
  - backend-application-cqrs
  - backend-domain-data
  - arquitetura-web-e-api-integrados
---

## O que é CQRS (e o que ele NÃO exige)

**CQRS (Command Query Responsibility Segregation)** separa operações que **alteram estado** (**Commands**) de operações que apenas **leem dados** (**Queries**).

> **Mitos comuns esclarecidos:** adotar CQRS **não** exige bancos de dados separados, microsserviços, Event Sourcing, mensageria assíncrona ou criar um DTO redundante para cada camada. No ZELLA, CQRS é aplicado **in-process** sobre um único `SmartZDbContext` usando `SmartZ.Mediator`.

- **Benefícios:** casos de uso coesos e testáveis, validação por operação (`FluentValidation`), pipeline transversal único (tracing, logging, validação, transação) e evolução independente de leitura e escrita.
- **Trade-offs:** maior número de classes/arquivos, indireção via mediator e risco de abstração excessiva se não houver convenções claras.

## Exemplo Real de Command no ZELLA (`Balanca/Associacoes`)

```text
API/SmartZ.Application/Features/Balanca/Associacoes/Commands/AssociarEmLote/
  AssociarEmLoteCommand.cs          # implementa ICommand<bool>, ITransactionalCommand
  AssociarEmLoteCommandHandler.cs   # orquestra domínio e repositórios
  AssociarEmLoteCommandValidator.cs # regras FluentValidation traduzidas via SharedResources
```

Quando o endpoint chama `mediator.Send(command, ct)`:

1. `TracingBehavior` abre `Activity` em `SmartZ.Mediator`.
2. `LoggingBehavior` registra início, duração e classificação de erro.
3. `ValidationBehavior` executa `AssociarEmLoteCommandValidator` e retorna `400 Problem Details` em falha.
4. `TransactionBehavior` (acionado por `ITransactionalCommand`) abre `ITransactionExecutor`, registra auditoria `Transacao`, executa o handler e faz commit + flush de `IPostCommitNotificationQueue` (ou rollback se houver inconsistências em `INotificador` ou exceção).

## Queries na Prática

Queries implementam `IQuery<TResponse>` e **não** implementam `ITransactionalCommand` — portanto ignoram a abertura de transação física no `TransactionBehavior`, focando em projeções leves, paginação (`X-Pagination`), filtros e isolamento contextual via `EscopoVisualizacaoUsuario`.

## Diferenciação: Commands/Queries vs. Results vs. Requests/Responses

| Conceito | Papel Arquitetural | Situação no ZELLA |
|---|---|---|
| **Command / Query** | Contrato de entrada do caso de uso na `Application` | **IMPLEMENTADO** (`ICommand<T>`, `IQuery<T>`) |
| **Result** | Saída do caso de uso retornada pelo Handler | **PARCIAL / EM EVOLUÇÃO** (coexiste com retornos legados) |
| **Request / Response HTTP** | Contrato de fronteira versionada (`SmartZ.API/Contracts/V1` e `V2`) | **IMPLEMENTADO** em v2.0.0 de `workspace-rules.md`; novos `DTOs` proibidos sem aprovação |
| **Convenção formal geral** | `ADR-PROP-ARQ-CQRS-CONTRACTS` | **PROPOSTO (NÃO APROVADO)** — não declarar como padrão fechado |

## Unit of Work (`ADR-ARQ-2026-11-UOW-01`)

Por decisão aprovada, **não existe `IUnitOfWork`**: `SmartZDbContext` (scoped) é a unidade de persistência EF Core e `EfCoreTransactionExecutor` (`SmartZ.TransactionAbstractions`) gerencia transações físicas raiz e participação de comandos nested.
