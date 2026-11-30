---
id: qualidade-estrategia-testes
title: Estratégia de Testes e Qualidade
section: qualidade
order: 1
summary: Inventário completo das suítes de testes backend (.NET xUnit, Testcontainers, NetArchTest, BenchmarkDotNet) e frontend (Vitest, Cypress, Stryker, ESLint, SDD/i18n).
tags:
  - testes
  - xunit
  - testcontainers
  - vitest
  - cypress
  - stryker
  - qualidade
status: verified
audience: internal
sources:
  - path: API/Scripts/Test-SmartZ.ps1
    note: Script oficial de execução de testes .NET (Unit, Integration, Architecture, Migration, All)
  - path: API/Tests/
    note: 4 projetos de teste VSTest + 2 executáveis auxiliares (PerformanceTests e ImportacaoWorkerHarness)
  - path: WEB/package.json
    note: Scripts Vitest, Cypress, Stryker, ESLint, architecture:types, i18n:validate e sdd:validate
  - path: docs/development/testing.md
    note: Diretrizes de níveis de teste e proibição de mockar DbContext para testar EF Core/SQL
related:
  - devops-cicd-infraestrutura
  - engenharia-governanca-sdd-agents
---

## Inventário de Projetos de Testes — Backend (`API/Tests/`)

Todos os projetos de teste backend usam **`net10.0`** e **xUnit `2.4.2`** (sem NUnit nem FluentAssertions). O script `API/Scripts/Test-SmartZ.ps1` descobre automaticamente os projetos VSTest e falha com código `3` caso zero testes sejam encontrados.

| Projeto | Tipo | Bibliotecas Principais | Escopo & Arquivos | Requisitos |
|---|---|---|---|---|
| `SmartZ.UnitTests` | Unitário | `xunit`, `Moq`, `coverlet.collector` | **378 `.cs`** (`Common`, `Contracts`, `Domain`, `Features`, `Observability`). *17 testes legados excluídos via `<Compile Remove>`.* | Local, sem Docker |
| `SmartZ.ArchitectureTests` | Arquitetural | `xunit`, `NetArchTest.eNhancedEdition` | **4 `.cs`**: `CqrsArchitectureTests`, `JanelaArchitectureTests`, `StructuralArchitectureTests`, `TransactionAbstractionsArchitectureTests` | Local, sem Docker |
| `SmartZ.IntegrationTests` | Integração | `xunit`, `WebApplicationFactory`, `Testcontainers.MsSql` | **89 `.cs`** (endpoints HTTP, Problem Details, OpenAPI, `TransactionBehavior`/`Executor`, observabilidade) | **Requer Docker** |
| `SmartZ.MigrationTests` | Migrations & Importações | `xunit`, `Moq`, `Testcontainers.MsSql`, EF Core | **31 `.cs`** (migrations SQL Server/Oracle, leitores `.xlsx` de `docs/imports/`, Hangfire) | **Requer Docker** |
| `SmartZ.PerformanceTests` | Benchmark *(auxiliar)* | `BenchmarkDotNet` `0.14.0` | `MediatorPipelineBenchmark.cs` (excluído do `Test-SmartZ.ps1`) | Execução manual |
| `SmartZ.ImportacaoWorkerHarness` | Harness *(auxiliar)* | Console referencing `API` e `Data` | Referenciado por `SmartZ.MigrationTests` (fora de `SmartZ.sln`) | Via MigrationTests |

### Comandos Oficiais — Backend

```powershell
API/Scripts/Test-SmartZ.ps1 -Project Unit
API/Scripts/Test-SmartZ.ps1 -Project Architecture
API/Scripts/Test-SmartZ.ps1 -Project Integration
API/Scripts/Test-SmartZ.ps1 -Project Migration
API/Scripts/Test-SmartZ.ps1 -Project Unit -CollectCoverage
```

## Inventário de Testes e Validadores — Frontend (`WEB/`)

O frontend **não** utiliza Karma, Jasmine ou Playwright. Toda a suíte moderna roda sobre **Vitest**, **Cypress** e **Stryker**:

| Camada | Ferramenta | Quantidade Observada | Comandos (`WEB/package.json`) |
|---|---|---|---|
| **Unitários** | Vitest `4.1.4` + `@angular/build:unit-test` + `@testing-library/angular` + `jsdom` | **506 `*.spec.ts`** (3 root, 7 core, 65 shared, 431 features) | `npm test`, `test:watch`, `test:cov`, `test:ui` |
| **Mutação** | Stryker `9.6.1` (`stryker.config.json`) | Alvo: `*.service.ts`, `core/models/**`, `shared/utils/**` | `test:mutation`, `test:mutation:changed`, `test:mutation:file` |
| **E2E** | Cypress `15.13.1` (`cypress/e2e/`) | **28 `*.cy.ts`** (auth, balança, ZECA, cockpit, fluxos, jornada completa, performance) | `cy:open`, `cy:run`, `cy:cov`, `cy:zeca:run` |
| **Componentes** | Cypress Angular Component Testing + Storybook `10.4.6` | **37 `*.cy.ts`** + **51 `*.stories.ts`** | `cy:open`, `storybook`, `build-storybook` |
| **Governança Estática** | ESLint 9 (`angular-eslint` + a11y) + scripts `WEB/tools/` | Regras de tipos, 4 idiomas i18n e SDD | `lint`, `architecture:types`, `i18n:validate`, `sdd:validate`, `sdd:metrics` |

## Notas de Qualidade e Limitações Conhecidas

- **Cobertura não inventada:** nenhum percentual de cobertura global é declarado aqui sem execução atual; `SPEC-WEB-cobertura-unitaria` registra meta de ≥50% para o WEB.
- **Oracle e MigrationTests:** não há fixture Oracle ativa; a suíte completa de `MigrationTests` teve execução interrompida em registro histórico (`2026-11-06`), e testes de schema legado possuem pendência documentada em `EscalationOperacionalId`.
- **Execução no CI:** atualmente a execução completa das suítes depende de disciplina local/manual, pois não há workflow de CI geral rodando em Pull Requests.
