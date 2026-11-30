# ZELLA Docs — Portal Independente de Documentação e Arquitetura

Aplicação Angular independente criada como diretório irmão de `ZELLA` (`../ZELLA`) para centralizar, organizar e apresentar a arquitetura técnica real do sistema **ZELLA** com rastreamento de evidências de código.

> **Isolamento:** Este projeto **não** depende do backend ZELLA em runtime, **não** modifica arquivos do repositório `ZELLA` e **não** replica regras normativas do ZELLA (que permanecem canônicas em `ZELLA/.agents/rules/workspace-rules.md`).

## Stack Tecnológica

- **Framework:** Angular 22 (Standalone Components, TypeScript `strict`, Signals, `ChangeDetectionStrategy.OnPush`, SCSS)
- **Renderização & Diagramas:** `marked`, `dompurify` (sanitização estrita), `highlight.js/lib/core`, `mermaid` (lazy-loaded, `securityLevel: 'strict'`, zoom/expand e alternativa textual)
- **Qualidade:** ESLint (`angular-eslint` + regras de acessibilidade), Prettier, Vitest (`@angular/build:unit-test`) e `node:test` para o pipeline documental

## Estrutura do Projeto

```text
ZELLA-DOCS/
  docs/
    content/          # Páginas editoriais em Markdown com frontmatter YAML
    catalogs/         # Catálogos estruturados (módulos, ADRs, endpoints, diagramas)
    inventory/        # Inventários da Fase 00, source-state.json e drift-report.md
    templates/        # Templates para novas páginas
    reports/          # INITIAL-GENERATION-REPORT.md
  public/
    docs/             # Assets JSON estáticos gerados em build time (não editar manualmente)
  scripts/
    documentation/    # Pipeline Node ESM (docs-build, docs-check, docs-scan, docs-sync)
  src/
    app/
      core/           # Models e Services (DocsData, Markdown, Search, Theme)
      layout/         # PortalShell (Header, Sidebar hierárquica, Search modal)
      shared/         # Icon, StatusBadge, MermaidDiagram, MarkdownViewer, EvidencePanel, SearchModal
      features/       # Home, DocPage, ModulesExplorer, EndpointsCatalog, DecisionsCatalog, DiagramsGallery
    styles/           # Design tokens (light/dark), reset e tipografia prose
```

## Instalação e Execução Local

```bash
npm install
npm start
```

O portal ficará disponível em `http://localhost:4300`.

## Scripts Disponíveis

| Comando | Descrição |
|---|---|
| `npm start` | Compila os assets documentais (`docs:build`) e inicia o servidor Angular na porta `4300` |
| `npm run build` | Executa `docs:build` e realiza o build de produção Angular em `dist/` |
| `npm test` | Executa `docs:build`, testes unitários Angular (Vitest) e testes dos scripts (`node:test`) |
| `npm run lint` | Executa ESLint + `angular-eslint` (inclui acessibilidade de templates) |
| `npm run docs:scan` | Compara o commit atual de `../ZELLA` com `docs/inventory/source-state.json` e gera `docs/inventory/drift-report.md` |
| `npm run docs:build` | Compila `docs/content/*.md` e `docs/catalogs/*.json` para `public/docs/` e gera o índice de busca |
| `npm run docs:check` | Valida frontmatter, IDs únicos, links internos, sintaxe Mermaid, segredos e existência dos arquivos referenciados no ZELLA |
| `npm run docs:sync` | Executa `scan` + `build` + `check` preservando todo conteúdo editorial |

## Como Adicionar Páginas ou Diagramas

1. Copie um template em `docs/templates/` para `docs/content/<id>.md`.
2. Preencha o frontmatter YAML com `status` real (`verified`, `partial`, `proposed` ou `pending-review`) e `sources` apontando para arquivos do ZELLA.
3. Para diagramas, utilize blocos cercados ```` ```mermaid Título do Diagrama ````.
4. Rode `npm run docs:build && npm run docs:check`.

## Segurança e Publicação Futura

- Este portal é destinado inicialmente ao **uso local/interno**.
- **Nunca** inclua credenciais, connection strings, tokens, chaves privadas ou dados pessoais.
- Não existe autenticação fictícia no frontend; antes de qualquer hospedagem externa futura, realize revisão de segurança e controle de acesso de infraestrutura (SSO/reverse proxy).

## Limitações Conhecidas

- A documentação reflete o snapshot do commit analisado (`8bb9533a6dc`); mudanças futuras no ZELLA exigem execução de `npm run docs:scan` e revisão editorial.
- Funcionalidades e integrações marcadas como `partial` ou `proposed` refletem lacunas reais do repositório ZELLA (ex.: `ADR-PROP-ARQ-CQRS-CONTRACTS` não aprovado, ausência de CI geral de testes e runtime Oracle sem fixture automatizada).
