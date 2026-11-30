# Regras de Arquitetura do ZELLA-DOCS

## Camadas e Responsabilidades

- **`src/app/core/`**: infraestrutura global singleton (`DocsDataService`, `MarkdownService`, `SearchService`, `ThemeService`), modelos globais (`portal-manifest.model.ts`, `search.model.ts`, `source-reference.model.ts`) e tipos globais (`core/types/`).
- **`src/app/layout/`**: estrutura visual compartilhada do portal (`portal-shell/` — header, sidebar hierárquica, busca global e outlet principal).
- **`src/app/shared/`**: componentes UI genuinamente reutilizáveis (`icon`, `status-badge`, `mermaid-diagram`, `markdown-viewer`, `evidence-panel`, `search-modal`) e modelos compartilhados (`shared/models/`).
- **`src/app/features/`**: funcionalidades independentes com rotas lazy-loaded e modelos locais (`home`, `documentation`, `modules`, `endpoints`, `decisions`, `diagrams`).

## Direção de Dependências

- `features/<A>` -> pode importar `shared/*` e `core/*`.
- `features/<A>` -> **proibido** importar arquivos internos de `features/<B>`.
- `shared/*` -> pode importar `core/*`, nunca `features/*`.
- **Dependências circulares são proibidas** (verificadas por `npm run architecture:check`).

## Separação Conteúdo vs. Apresentação

- Todo conteúdo documental vive em `docs/content/*.md` e `docs/catalogs/*.json`.
- Componentes Angular não devem conter documentação extensa hardcoded.
- O build (`npm run docs:build`) gera assets estáticos em `public/docs/`, eliminando dependência de filesystem ou backend ZELLA em runtime.
