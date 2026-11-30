# Inventário do Repositório ZELLA

- **Repositório analisado:** `C:\Users\erick.alves\Documents\GitHub\ZELLA`
- **Remote Git:** `https://github.com/Zella-Sistemas/ZELLA`
- **Branch de referência:** `stg`
- **Commit de referência:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2`
- **Data da análise:** `2026-11-30`
- **Modo de acesso:** Somente leitura (nenhum arquivo do repositório original foi alterado)

## 1. Estrutura de Diretórios na Raiz

| Diretório / Arquivo | Responsabilidade | Tipo de Evidência |
|---|---|---|
| `API/` | Backend .NET 10 (`SmartZ.sln`), 15 projetos na solution + 1 harness de teste fora da solution | Código-fonte e `API/SmartZ.sln` |
| `WEB/` | Frontend Angular 21 (`smartz-web` v3.0.0), testes Vitest/Cypress, Storybook e validadores em `WEB/tools/` | Código-fonte e `WEB/package.json` |
| `docs/` | Documentação técnica, arquitetura, ADRs, propostas, SDD, especificações, operações, auditorias e relatórios | Documentação versionada |
| `.agents/` | Governança de agentes (v2.1.0), regras normativas (`workspace-rules.md`) e 5 skills especializadas | Governança versionada |
| `.github/workflows/` | 6 workflows GitHub Actions (4 deploy IIS PRD/QAS, 1 template reutilizável, 1 validação de PR ZECA) | Configuração CI/CD |
| `AGENTS.md` | Ponto de entrada operacional do repositório para agentes | Governança versionada |

## 2. Projetos Backend (`API/SmartZ.sln`)

Gerenciamento central de pacotes via `API/Directory.Packages.props` (`ManagePackageVersionsCentrally=true`, `CentralPackageTransitivePinningEnabled=true`) e SDK fixado em `API/global.json` (`10.0.100`). Todos os projetos têm `TargetFramework = net10.0`.

| Projeto | Responsabilidade | Ponto de Entrada / Artefato | Status |
|---|---|---|---|
| `SmartZ.API` | Host HTTP Minimal APIs (14 módulos, 198 arquivos de endpoints), SignalR (4 hubs ativos), Hangfire condicional, Swagger/Scalar (Dev), Health Checks | `API/SmartZ.API/Program.cs` | Ativo |
| `SmartZ.Application` | Casos de uso CQRS (Commands, Queries, Handlers, Validators) em 15 módulos funcionais + Pipeline Behaviors | `API/SmartZ.Application/DependencyInjection.cs` | Ativo |
| `SmartZ.Domain` | Entidades (26 categorias em `Models/`), 144 arquivos com enums, Value Objects, exceções de domínio, interfaces de repositório/serviço, recursos i18n (`SharedResources.*.resx`) | `API/SmartZ.Domain/SmartZ.Domain.csproj` | Ativo |
| `SmartZ.Data` | Persistência EF Core 10 (`SmartZDbContext` parcial em 6 arquivos), 254 repositórios, 234 mappings, `AuditLogInterceptor`, `EfCoreTransactionExecutor`, Outbox | `API/SmartZ.Data/Extensions/DbContextExtensions.cs` | Ativo |
| `SmartZ.Mediator` | Mediator customizado in-process (sem dependência de MediatR) | `API/SmartZ.Mediator/ServiceCollectionExtensions.cs` | Ativo |
| `SmartZ.TransactionAbstractions` | Contratos folha sem dependências (`ITransactionExecutor`, `ITransactionScope`, `TransactionExecutionContext`) | `API/SmartZ.TransactionAbstractions/SmartZ.TransactionAbstractions.csproj` | Ativo |
| `SmartZ.ServiceDefaults` | OpenTelemetry (Logs, Metrics, Traces), resiliência HTTP (Polly), Service Discovery e endpoints `/health` e `/alive` | `API/SmartZ.ServiceDefaults/Extensions.cs` | Ativo |
| `SmartZ.SqlServer.Migrations` | Assembly de migrations EF Core para SQL Server (81 migrations) | `API/SmartZ.SqlServer.Migrations/SmartZ.SqlServer.Migrations.csproj` | Ativo |
| `SmartZ.Oracle.Migrations` | Assembly de migrations EF Core para Oracle (53 migrations) | `API/SmartZ.Oracle.Migrations/SmartZ.Oracle.Migrations.csproj` | Versionado (runtime Oracle sem validação automatizada) |
| `SmartZ.AppHost` | Orquestração local .NET Aspire 13.5.4 (`smartz-api` + `smartz-frontend`) | `API/SmartZ.AppHost/Program.cs` | Dev local |
| `SmartZ.UnitTests` | Testes unitários (xUnit 2.4.2, Moq, 378 arquivos `.cs`; 17 legados excluídos via `Compile Remove`) | `API/Tests/SmartZ.UnitTests/SmartZ.UnitTests.csproj` | Ativo |
| `SmartZ.IntegrationTests` | Testes de integração HTTP/BD (`WebApplicationFactory`, Testcontainers SQL Server, 89 arquivos `.cs`) | `API/Tests/SmartZ.IntegrationTests/SmartZ.IntegrationTests.csproj` | Ativo (requer Docker) |
| `SmartZ.ArchitectureTests` | Testes arquiteturais (`NetArchTest.eNhancedEdition`, 4 arquivos `.cs`) | `API/Tests/SmartZ.ArchitectureTests/SmartZ.ArchitectureTests.csproj` | Ativo |
| `SmartZ.MigrationTests` | Testes de migrations e importação de planilhas (Testcontainers SQL Server, 31 arquivos `.cs`) | `API/Tests/SmartZ.MigrationTests/SmartZ.MigrationTests.csproj` | Ativo (requer Docker) |
| `SmartZ.PerformanceTests` | Benchmarks com BenchmarkDotNet (`MediatorPipelineBenchmark.cs`) | `API/Tests/SmartZ.PerformanceTests/SmartZ.PerformanceTests.csproj` | Auxiliar (fora de `Test-SmartZ.ps1`) |
| `SmartZ.ImportacaoWorkerHarness` | Executável console auxiliar (fora da `.sln`, referenciado por `SmartZ.MigrationTests`) | `API/Tests/SmartZ.ImportacaoWorkerHarness/Program.cs` | Auxiliar de teste |

## 3. Projeto Frontend (`WEB/`)

| Item | Evidência | Detalhe |
|---|---|---|
| Nome e versão | `WEB/package.json` | `smartz-web` v`3.0.0` (`"type": "module"`) |
| Framework | `WEB/package.json`, `WEB/src/app/app.config.ts` | Angular `^21.2.25`, standalone components, `provideZonelessChangeDetection()` |
| UI & Estilos | `WEB/package.json`, `WEB/src/styles.scss` | PrimeNG `^21.0.0` (`SmartzPreset` baseado em Aura), PrimeFlex 4, PrimeIcons 7, SCSS, temas claro/escuro/alto contraste |
| i18n | `WEB/src/app/app.config.ts`, `WEB/public/i18n/` | `@jsverse/transloco` `^8.2.1` com 4 idiomas (`pt`, `en`, `es`, `fr`) |
| Tempo real | `WEB/src/app/shared/services/signalr.service.ts` | `@microsoft/signalr` `^10.0.0` (`/hub/notificacao`) |
| Features | `WEB/src/app/features/` | 11 diretórios de features (`autenticacao`, `balanca`, `checklist`, `configuracao`, `documentos`, `frota`, `gestao`, `logistica`, `organizacao`, `processos`, `relatorios`) |
| Testes | `WEB/angular.json`, `WEB/cypress.config.ts`, `WEB/stryker.config.json` | 506 specs Vitest, 28 E2E Cypress, 37 component specs Cypress, 51 stories Storybook, Stryker mutation testing |
| Ferramentas locais | `WEB/tools/` | `sdd-validator`, `architecture/type-declarations-check.js`, `localization/validate-resources.js` |

## 4. Artefatos de Infraestrutura e Configuração Versionados vs. Implantação Comprovada

| Artefato | Local | Estado Real |
|---|---|---|
| Deploy Windows IIS (PRD e QAS) | `.github/workflows/pipeline-{prd,stg}-{api,web}.yml` | **Ativo em CD** via self-hosted runner `CI-ZELLA-GERAL` |
| Provisionamento de chaves de documentos | `API/deploy/criptografia/Gerenciar-CriptografiaDocumentos.ps1` | **Ativo** nos pipelines de API |
| Dockerfiles e `docker-compose*.yml` | `API/Dockerfile`, `API/docker-compose*.yml`, `WEB/Dockerfile`, `WEB/nginx.conf` | **Somente versionado / dev local** (nenhum workflow constrói ou publica imagens) |
| `.NET Aspire AppHost` | `API/SmartZ.AppHost/` | **Dev local** |
| Template reutilizável IIS | `.github/workflows/template-deploy-api.yml` | **Versionado, não chamado** por outros workflows |
| CI geral de testes | `.github/workflows/` | **Ausente** (removido segundo `API/README.md`; existe apenas `validate-zeca-integration.yml` em PRs) |
