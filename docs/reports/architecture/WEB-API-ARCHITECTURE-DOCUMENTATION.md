# Relatório — Documentação Aprofundada WEB Feature-Based e API CQRS

- **Data:** `2026-11-30`
- **Commit ZELLA de referência:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2` (`stg`)

## 1. Páginas Criadas / Ampliadas no Portal

| ID da Página | Seção | Rota no Portal | Foco |
|---|---|---|---|
| `frontend-feature-based-conceito` | Frontend | `/docs/frontend-feature-based-conceito` | Conceito Feature-Based, trade-offs e estudo real de `checklist`, `organizacao` e `logistica` |
| `frontend-fluxos-e-desenvolvimento` | Frontend | `/docs/frontend-fluxos-e-desenvolvimento` | Fluxos de navegação/dados/erros, Signals vs RxJS, tabela comparativa `ZELLA/WEB` vs `ZELLA-DOCS` e guia passo a passo |
| `backend-cqrs-conceito-e-pratica` | Backend | `/docs/backend-cqrs-conceito-e-pratica` | Conceito CQRS, mitos esclarecidos, exemplo real `AssociarEmLoteCommand`, `Results`/`Requests`/`Responses`, `ADR-PROP-ARQ-CQRS-CONTRACTS` (não aprovado) e UoW (`ADR-ARQ-2026-11-UOW-01`) |
| `arquitetura-web-e-api-integrados` | Arquitetura | `/docs/arquitetura-web-e-api-integrados` | Complementaridade Feature-Based + CQRS, corte vertical real `OrdemPesagem` e Guias A (leitura), B (escrita) e C (protegida) |
| `seguranca-claims-permissoes` | Segurança | `/docs/seguranca-claims-permissoes` | Arquitetura real de autorização WEB/API, isolamento `EscopoVisualizacaoUsuario`, diagrama Mermaid e links para os 3 catálogos interativos |

## 2. Catálogos Interativos e Governança Adicionados

- **Rotas interativas de segurança:** `/seguranca/claims` (`PermissionCatalogComponent`), `/seguranca/matriz` (`AuthorizationMatrixComponent`), `/seguranca/divergencias` (`AuthorizationFindingsComponent`).
- **Governança atualizada:** `AGENTS.md`, `.agents/rules/authorization-traceability.md`, `.agents/skills/map-authorization-claims/SKILL.md`, `.agents/skills/document-full-stack-feature/SKILL.md`, `.agents/workflows/update-authorization-matrix.md`.
- **Relatórios de segurança gerados:** `docs/reports/security/AUTH-DOC-01-WEB.md` a `AUTH-DOC-05-VALIDATION.md`.
