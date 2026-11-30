# GOV-00 — Auditoria Estrutural do ZELLA-DOCS

- **Data:** `2026-11-30`
- **Escopo:** Estrutura Angular (`src/app/`), conteúdo documental (`docs/`), scripts (`scripts/`), governança (`.agents/` e `AGENTS.md`) e CI (`.github/workflows/`).

## 1. Diagnóstico Inicial e Ações Executadas

| Área | Inconsistência Identificada | Ação Executada |
|---|---|---|
| Componentes Angular (`src/app/`) | 13 de 14 componentes possuíam `template` e `styles` inline | Todos os 14 componentes foram padronizados em 3 arquivos físicos (`.ts` + `.html` + `.scss`) com `templateUrl`, `styleUrl` e `OnPush` |
| Modelos e Interfaces | Arquivo monolítico `core/models/docs.models.ts` + tipos inline em `theme.service.ts`, `markdown.service.ts` e `markdown-viewer.component.ts` | Removido `docs.models.ts`; tipos distribuídos em `core/models/`, `core/types/`, `shared/models/` e `features/<feature>/models/` |
| Acessibilidade de Templates | 7 erros `@angular-eslint/template/click-events-have-key-events` e `interactive-supports-focus` em modais/backdrops | Backdrops convertidos para `<button type="button">` semânticos com `aria-label` |
| Validação Arquitetural | Inexistente | Implementado `scripts/architecture/architecture-check.mjs` baseado em AST TypeScript + testes de regressão |
| Validação Documental | Sem `markdownlint-cli2` e sem schema Zod | Adicionados `.markdownlint-cli2.jsonc`, `FrontmatterSchema` (Zod) e scripts modulares `docs:lint`, `docs:validate`, `docs:links`, `docs:mermaid`, `docs:references`, `docs:check:local` |
| Governança & CI | Ausentes `AGENTS.md`, `.agents/`, `.github/workflows/ci.yml` | Criados `AGENTS.md`, 6 rules, 7 skills, 4 workflows e pipeline CI completo |
| Referência quebrada | `backend-application-cqrs.md` apontava para `API/SmartZ.Mediator/ServiceCollectionExtensions.cs` | Corrigido para `API/SmartZ.Mediator/DependencyInjection/ServiceCollectionExtensions.cs` |
