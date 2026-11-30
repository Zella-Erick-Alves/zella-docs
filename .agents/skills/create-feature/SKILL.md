---
name: create-feature
description: Cria uma nova feature Angular no ZELLA-DOCS seguindo arquitetura feature-based, 3 arquivos por componente e modelos separados.
---

# Skill: create-feature

## Objetivo e Quando Utilizar
Utilize ao adicionar uma nova área funcional ao portal ZELLA-DOCS em `src/app/features/<nome>/`.

## Pré-condições
- Ler `AGENTS.md`, `.agents/rules/feature-based.md`, `.agents/rules/angular-components.md` e `.agents/rules/typescript-models.md`.

## Procedimento
1. Crie `src/app/features/<feature>/` com apenas as subpastas necessárias (`models/`, `services/`, `components/`).
2. Crie cada componente com 3 arquivos físicos: `<nome>.component.ts`, `<nome>.component.html`, `<nome>.component.scss` (Standalone + `OnPush`, sem `template`/`styles` inline).
3. Declare interfaces e types exclusivamente em `models/*.model.ts` ou `types/*.types.ts` e importe com `import type`.
4. Registre a rota lazy-loaded em `src/app/app.routes.ts`.
5. Adicione testes unitários `*.spec.ts`.

## Validações e Critérios de Aceite
- `npm run lint` sem erros.
- `npm run architecture:check` sem violações.
- `npm test` e `npm run build` passando.
