---
name: create-documentation-page
description: Cria uma página Markdown em docs/content/ com frontmatter Zod válido, referências ao código ZELLA e compilação no portal.
---

# Skill: create-documentation-page

## Objetivo e Quando Utilizar
Utilize ao documentar um módulo, integração, fluxo ou decisão arquitetural do sistema ZELLA.

## Procedimento
1. Verifique as evidências reais no repositório `../ZELLA` (somente leitura).
2. Copie um template de `docs/templates/` para `docs/content/<id>.md`.
3. Preencha o frontmatter obrigatório (`id`, `title`, `section`, `order`, `summary`, `status`, `audience`, `sources`, `related`).
4. Nunca marque como `verified` sem evidência real; nunca apresente ADR proposto como aprovado; nunca inclua segredos.
5. Execute `npm run docs:build` e `npm run docs:check`.

## Validações
- `npm run docs:lint`, `npm run docs:validate`, `npm run docs:links`, `npm run docs:mermaid`, `npm run docs:references`.
