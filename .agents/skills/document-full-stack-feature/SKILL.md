---
name: document-full-stack-feature
description: Documenta uma funcionalidade ponta a ponta conectando WEB Feature-Based, API CQRS (SmartZ.Mediator), persistência e matriz de autorização no ZELLA-DOCS.
---

# Skill: document-full-stack-feature

## Objetivo e Quando Utilizar
Utilize ao documentar padrões ou cortes verticais entre `ZELLA/WEB` e `ZELLA/API`.

## Procedimento
1. Inspecione no `../ZELLA` a rota Angular (`*.routes.ts`), componentes, service, endpoint Minimal API (`Endpoints/`), Command/Query/Handler/Validator (`Application/Features/`) e entidades (`Domain/Models/`).
2. Confirme o status real de ADRs relacionados (nunca declare `ADR-PROP-ARQ-CQRS-CONTRACTS` como aprovado enquanto permanecer proposto).
3. Crie ou atualize o Markdown em `docs/content/` com diagrama Mermaid de sequência e seção `sources` verificável.
4. Referencie a [Matriz WEB × API](/seguranca/matriz) sem duplicar o catálogo de permissões.
5. Execute `npm run docs:build && npm run docs:check`.
