# Relatório de Padronização de Componentes e Modelos — ZELLA-DOCS

- **Data:** `2026-11-30`
- **Validador automatizado:** `npm run architecture:check` (`scripts/architecture/architecture-check.mjs`)

## 1. Resumo Quantitativo

| Métrica | Quantidade |
|---|---:|
| Componentes Angular analisados | **14** |
| Componentes com `template` inline antes da padronização | **13** |
| Componentes com `styles` inline antes da padronização | **12** |
| Componentes convertidos para 3 arquivos (`.ts` + `.html` + `.scss`) | **13** (total atual: **14/14** em conformidade) |
| Interfaces/Types extraídos de services/componentes/monólito | **22** declarações organizadas em **11** arquivos `*.model.ts` / `*.types.ts` |
| Arquivos monolíticos removidos | **1** (`src/app/core/models/docs.models.ts`) |
| Violações remanescentes detectadas por `architecture:check` | **0** |

## 2. Componentes Padronizados (3 Arquivos Físicos)

1. `src/app/app.{ts,html,scss}`
2. `src/app/layout/portal-shell/portal-shell.component.{ts,html,scss}`
3. `src/app/shared/components/icon/icon.component.{ts,html,scss}`
4. `src/app/shared/components/status-badge/status-badge.component.{ts,html,scss}`
5. `src/app/shared/components/evidence-panel/evidence-panel.component.{ts,html,scss}`
6. `src/app/shared/components/markdown-viewer/markdown-viewer.component.{ts,html,scss}`
7. `src/app/shared/components/mermaid-diagram/mermaid-diagram.component.{ts,html,scss}`
8. `src/app/shared/components/search-modal/search-modal.component.{ts,html,scss}`
9. `src/app/features/home/home.component.{ts,html,scss}`
10. `src/app/features/documentation/doc-page.component.{ts,html,scss}`
11. `src/app/features/modules/modules-explorer.component.{ts,html,scss}`
12. `src/app/features/endpoints/endpoints-catalog.component.{ts,html,scss}`
13. `src/app/features/decisions/decisions-catalog.component.{ts,html,scss}`
14. `src/app/features/diagrams/diagrams-gallery.component.{ts,html,scss}`

## 3. Reorganização de Models e Types

- `src/app/core/types/theme-mode.types.ts` (`ThemeMode`, extraído de `theme.service.ts`)
- `src/app/core/types/doc-status.types.ts` (`DocStatus`, `DocAudience`)
- `src/app/core/models/portal-manifest.model.ts` (`PortalMetadata`, `DocNavItem`, `DocSectionGroup`, `DocsManifest`)
- `src/app/core/models/source-reference.model.ts` (`SourceReference`)
- `src/app/core/models/search.model.ts` (`SearchEntryKind`, `SearchIndexItem`, `SearchResultItem`, `SearchFilterTab`)
- `src/app/shared/models/markdown-segment.model.ts` (`RenderedSegment`, `TrustedSegment` — extraídos de `markdown.service.ts` e `markdown-viewer.component.ts`)
- `src/app/features/documentation/models/doc-page.model.ts`
- `src/app/features/modules/models/module-catalog.model.ts`
- `src/app/features/decisions/models/adr-catalog.model.ts`
- `src/app/features/endpoints/models/endpoint-catalog.model.ts`
- `src/app/features/diagrams/models/diagram-catalog.model.ts`

## 4. Proteções Permanentes Adicionadas

- `angular.json`: schematics `@schematics/angular:component` configurados com `standalone: true`, `inlineTemplate: false`, `inlineStyle: false`, `style: "scss"`, `changeDetection: "OnPush"`.
- `scripts/architecture/architecture-check.mjs`: análise AST TypeScript bloqueando templates/styles inline, interfaces/types em componentes ou services, nomes-base divergentes, imports entre features e ciclos.
- `scripts/architecture/architecture-check.test.mjs`: testes de regressão validando casos positivos e negativos.
- `.github/workflows/ci.yml`: executa `npm run architecture:check` em todo push/PR.
