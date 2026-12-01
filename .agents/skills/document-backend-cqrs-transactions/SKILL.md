---
name: document-backend-cqrs-transactions
description: Atualiza a documentação de Minimal APIs, SmartZ.Mediator, Pipeline Behaviors, Unit of Work (ADR-ARQ-2026-11-UOW-01) e Outbox no ZELLA-DOCS.
---

# Skill: Documentar Minimal APIs, SmartZ.Mediator e Transações

1. Execute `npm run docs:api:scan` para regenerar `docs/generated/api/{endpoint-catalog,mediator-catalog,transaction-catalog}.json`.
2. Confirme a ordem real dos behaviors em `API/SmartZ.Application/DependencyInjection.cs` e o texto aprovado de `ADR-ARQ-2026-11-UOW-01`.
3. Nunca apresente `ADR-PROP-ARQ-CQRS-CONTRACTS` (PROPOSED) como totalmente implementado nem afirme que existe `IUnitOfWork`.
4. Valide com `npm run docs:architecture:validate` e `npm run docs:check`.
