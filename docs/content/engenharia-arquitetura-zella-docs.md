---
id: engenharia-arquitetura-zella-docs
title: Arquitetura do Próprio ZELLA Docs
section: engenharia
order: 3
summary: Arquitetura feature-based do portal ZELLA-DOCS, padrão obrigatório de 3 arquivos por componente, modelos separados, validação AST, Markdown/Zod e CI.
tags:
  - zella-docs
  - feature-based
  - angular
  - governanca
  - ci
status: verified
audience: internal
sources:
  - path: AGENTS.md
    note: Regras de isolamento e leitura do repositório ZELLA
related:
  - engenharia-manutencao-portal
  - engenharia-governanca-sdd-agents
---

## Arquitetura Feature-Based (`src/app/`)

O portal **ZELLA Docs** utiliza **Angular 22** com organização feature-based e fronteiras verificadas automaticamente via AST (`npm run architecture:check`):

```text
src/app/
  core/
    models/       # portal-manifest.model.ts, search.model.ts, source-reference.model.ts
    services/     # DocsDataService, MarkdownService, SearchService, ThemeService
    types/        # doc-status.types.ts, theme-mode.types.ts
  layout/
    portal-shell/ # portal-shell.component.{ts,html,scss}
  shared/
    components/   # icon, status-badge, mermaid-diagram, markdown-viewer, evidence-panel, search-modal
    models/       # markdown-segment.model.ts
  features/
    home/
    documentation/ (+ models/doc-page.model.ts)
    modules/       (+ models/module-catalog.model.ts)
    endpoints/     (+ models/endpoint-catalog.model.ts)
    decisions/     (+ models/adr-catalog.model.ts)
    diagrams/      (+ models/diagram-catalog.model.ts)
```

## Padrão Obrigatório de Componentes e Modelos

1. **Três arquivos físicos por `@Component`:** `.ts` + `.html` (`templateUrl`) + `.scss` (`styleUrl`). `template` e `styles` inline são proibidos e bloqueados por `npm run architecture:check`.
2. **Interfaces e types separados:** declarações nomeadas de `interface` e `type` são proibidas dentro de componentes, services, guards, interceptors ou rotas; devem residir em `*.model.ts` ou `*.types.ts` próximos à feature proprietária e ser importadas com `import type`.
3. **Angular CLI Schematics (`angular.json`):** configurado com `standalone: true`, `inlineTemplate: false`, `inlineStyle: false`, `style: "scss"` e `changeDetection: "OnPush"`.

## Pipeline de Validação e CI (`.github/workflows/ci.yml`)

| Comando | O que Valida |
|---|---|
| `npm run lint` | ESLint 10 + `angular-eslint` 22 (TypeScript, templates e acessibilidade) |
| `npm run architecture:check` | AST TypeScript: 3 arquivos por componente, `OnPush`, modelos separados, fronteiras entre features e ausência de ciclos |
| `npm run docs:lint` | `markdownlint-cli2` sobre `docs/content/**/*.md` |
| `npm run docs:validate` | Schema Zod de frontmatter, IDs únicos, corpo não vazio e detecção de segredos |
| `npm run docs:links` | Links internos `/docs/<id>` e referências `related` |
| `npm run docs:mermaid` | Sintaxe e segurança dos blocos Mermaid em páginas e `diagrams.json` |
| `npm run docs:references` | Existência física dos caminhos em `sources` no repositório `../ZELLA` (quando presente) |
| `npm run docs:check` | Executa `docs:lint` + todas as validações documentais |
| `npm run docs:check:local` | Executa em CI sem exigir clone local de `ZELLA` |
| `npm test` | Testes unitários Vitest (`src/app/**/*.spec.ts`) + `node:test` dos scripts documentais e arquiteturais |
| `npm run build` | Compila `public/docs/` e executa o build de produção Angular |
