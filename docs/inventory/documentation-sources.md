# Fontes Documentais Consultadas no ZELLA

- **Commit analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2`
- **Data da análise:** `2026-11-30`

## 1. Governança e Regras (`.agents/` e Raiz)

| Arquivo | Finalidade | Status |
|---|---|---|
| `AGENTS.md` | Ponto de entrada operacional do repositório | Vigente |
| `.agents/README.md` | Hierarquia de precedência e responsabilidades | Vigente (drift de número de versão na linha 5) |
| `.agents/VERSION.md` | Versão atual das instruções (`2.1.0`) | Vigente |
| `.agents/CHANGELOG.md` | Histórico de alterações de governança (`1.0.0` -> `2.1.0`) | Vigente |
| `.agents/rules/workspace-rules.md` | Regras normativas de implementação, segurança, i18n, testes e clean code | Vigente |
| `.agents/skills/*/SKILL.md` | 5 skills (`spec-driven-change`, `validar-acessibilidade-a11y`, `validar-arquitetura`, `validar-backend-cqrs`, `validar-frontend-angular`) | Vigente |

## 2. Documentação de Arquitetura (`docs/architecture/`)

| Arquivo / Pasta | Finalidade |
|---|---|
| `docs/README.md` | Índice central e política de organização documental |
| `docs/architecture/backend.md` | Camadas backend, grafo de projetos, pipeline Mediator e exceções |
| `docs/architecture/frontend.md` | Arquitetura Angular 21, interceptors, erros e testes |
| `docs/architecture/data-and-persistence.md` | EF Core, providers SQL Server/Oracle, migrations e `SmartZDbContext` |
| `docs/architecture/security.md` | JWT, cookies `HttpOnly`, validação de `Sessao`, autoatendimento e RBAC |
| `docs/architecture/integrations.md` | Fronteiras de Clients, inbound/outbound e ausência de atomicidade distribuída |
| `docs/architecture/problem-details.md` | Contrato RFC 9457, `X-Correlation-ID` e mapeamento de códigos HTTP |
| `docs/architecture/localization.md` | Convenções de localização em 4 idiomas (`pt`, `en`, `es`, `fr`) |
| `docs/architecture/transactional/` | `UNIT-OF-WORK.md`, `ARQUITETURA-TRANSACIONAL-ATUAL.md`, `MATRIZ-VALIDACAO-TRANSACIONAL.md` |
| `docs/architecture/decisions/` | 12 ADRs (aprovados, parcialmente implementados e substituídos) |
| `docs/architecture/proposals/` | 4 propostas arquiteturais (incluindo `ADR-PROP-ARQ-CQRS-CONTRACTS.md` não aprovado) |

## 3. SDD, Especificações, Desenvolvimento e Operação

| Arquivo / Pasta | Finalidade |
|---|---|
| `docs/sdd/README.md` | Processo SDD por nível de risco (1–3), estados independentes e IDs canônicos |
| `docs/sdd/templates/` | 4 templates (`feature-spec`, `implementation-plan`, `task-breakdown`, `validation-report`) |
| `docs/specifications/features/README.md` | Catálogo de 107 diretórios catalogados (110 no disco) e 10 specs avulsas catalogadas |
| `docs/development/testing.md` | Estratégia de testes backend e frontend |
| `docs/operations/` | Runbooks de Hangfire/IIS, reconciliação Dashboard, OCR e `pending-rollout.md` |
| `API/README.md` e `WEB/README.md` | Guias locais de setup, build e testes |

## 4. Fontes de Código-Fonte Verificadas

- `API/SmartZ.sln`, `API/Directory.Packages.props`, `API/global.json`
- `API/SmartZ.API/Program.cs`, `Configuration/*.cs`, `Extensions/*.cs`, `Endpoints/**/*.cs`, `Middleware/ApiExceptionHandler.cs`, `Infrastructure/Execution/RequestCorrelationMiddleware.cs`
- `API/SmartZ.Application/DependencyInjection.cs`, `Common/Behaviors/*.cs`, `Features/**`
- `API/SmartZ.Domain/Models/**`, `Interfaces/**`, `ValueObjects/**`
- `API/SmartZ.Data/Context/SmartZDbContext*.cs`, `Interceptors/AuditLogInterceptor.cs`, `Transaction/EfCoreTransactionExecutor.cs`, `Extensions/DbContextExtensions.cs`
- `API/SmartZ.ServiceDefaults/Extensions.cs`, `API/SmartZ.AppHost/Program.cs`
- `API/Scripts/Test-SmartZ.ps1`, `API/Tests/**/*.csproj`
- `WEB/package.json`, `WEB/angular.json`, `WEB/tsconfig.json`, `WEB/eslint.config.js`, `WEB/vitest.angular.config.ts`, `WEB/cypress.config.ts`, `WEB/stryker.config.json`
- `WEB/src/app/app.config.ts`, `WEB/src/app/app.routes.ts`, `WEB/src/app/core/**`, `WEB/src/app/shared/**`, `WEB/src/app/features/**`
- `.github/workflows/*.yml`
