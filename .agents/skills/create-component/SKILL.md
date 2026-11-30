---
name: create-component
description: Cria um componente Angular no ZELLA-DOCS estritamente com 3 arquivos separados (.ts, .html, .scss), Standalone e OnPush.
---

# Skill: create-component

## Objetivo e Quando Utilizar
Utilize ao criar qualquer componente em `features/`, `shared/components/` ou `layout/`.

## Procedimento
1. Prefira gerar via Angular CLI (`npx ng generate component ...`), que usa os schematics configurados em `angular.json` (`inlineTemplate: false`, `inlineStyle: false`, `style: "scss"`, `changeDetection: "OnPush"`).
2. Garanta que `templateUrl` e `styleUrl` apontem para arquivos com o mesmo nome-base no mesmo diretório.
3. Mova qualquer `interface` ou `type` nomeado para `models/*.model.ts` ou `types/*.types.ts`.
4. Garanta acessibilidade (`@angular-eslint/template/accessibility`) e zero emojis na interface.

## Validações
- `npm run architecture:check` e `npm run lint`.
