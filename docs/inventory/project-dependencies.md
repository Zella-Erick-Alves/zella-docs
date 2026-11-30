# Dependências entre Projetos e Pacotes do ZELLA

- **Commit analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2`
- **Data da análise:** `2026-11-30`
- **Fontes:** `API/SmartZ.sln`, `API/**/*.csproj`, `API/Directory.Packages.props`, `WEB/package.json`

## 1. Grafo de Referências entre Projetos .NET (`ProjectReference`)

| Projeto | Depende Diretamente de |
|---|---|
| `SmartZ.Mediator` | *(nenhum projeto interno — folha)* |
| `SmartZ.TransactionAbstractions` | *(nenhum projeto interno — folha zero-dependências)* |
| `SmartZ.ServiceDefaults` | *(nenhum projeto interno — folha)* |
| `SmartZ.Domain` | `SmartZ.Mediator` |
| `SmartZ.Data` | `SmartZ.Domain`, `SmartZ.Mediator`, `SmartZ.TransactionAbstractions` |
| `SmartZ.Application` | `SmartZ.Domain`, `SmartZ.Data` *(exceção documentada por `TransactionBehavior`)*, `SmartZ.Mediator`, `SmartZ.TransactionAbstractions` |
| `SmartZ.SqlServer.Migrations` | `SmartZ.Data` |
| `SmartZ.Oracle.Migrations` | `SmartZ.Data` |
| `SmartZ.API` | `SmartZ.Application`, `SmartZ.Data`, `SmartZ.Domain`, `SmartZ.Mediator`, `SmartZ.SqlServer.Migrations`, `SmartZ.Oracle.Migrations`, `SmartZ.ServiceDefaults` |
| `SmartZ.AppHost` | `SmartZ.API` (orquestra também `WEB/` via `Aspire.Hosting.NodeJs`) |
| `SmartZ.UnitTests` | `SmartZ.Application`, `SmartZ.API`, `SmartZ.Domain`, `SmartZ.Data`, `SmartZ.Mediator`, `SmartZ.TransactionAbstractions` |
| `SmartZ.ArchitectureTests` | `SmartZ.API`, `SmartZ.Application`, `SmartZ.Domain`, `SmartZ.Mediator`, `SmartZ.SqlServer.Migrations`, `SmartZ.TransactionAbstractions` |
| `SmartZ.IntegrationTests` | `SmartZ.API`, `SmartZ.Application`, `SmartZ.Data`, `SmartZ.Domain`, `SmartZ.Mediator`, `SmartZ.SqlServer.Migrations`, `SmartZ.TransactionAbstractions` |
| `SmartZ.MigrationTests` | `SmartZ.API`, `SmartZ.TransactionAbstractions`, `SmartZ.Data`, `SmartZ.Domain`, `SmartZ.Oracle.Migrations`, `SmartZ.SqlServer.Migrations`, `SmartZ.ImportacaoWorkerHarness` |
| `SmartZ.PerformanceTests` | `SmartZ.Application`, `SmartZ.Domain`, `SmartZ.Mediator` |

### Observação sobre a Exceção `SmartZ.Application -> SmartZ.Data`

Conforme `docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md` (`ADR-ARQ-2026-11-UOW-01`, aprovado em `2026-11-05`) e `docs/architecture/data-and-persistence.md`:

- A migração de consumidores diretos de `SmartZDbContext` na camada `Application` reduziu o acoplamento direto para **1 arquivo**: `API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs`.
- A referência de projeto `SmartZ.Application -> SmartZ.Data` permanece ativa por essa razão, e `SmartZ.TransactionAbstractions` foi mantido como projeto folha sem dependências para evitar ciclo `Data <-> Application`.

## 2. Principais Pacotes Backend (`API/Directory.Packages.props`)

| Categoria | Pacotes e Versões |
|---|---|
| Persistência & Banco | `Microsoft.EntityFrameworkCore.*` (`10.0.7`), `Oracle.EntityFrameworkCore` (`10.23.26200`), `Oracle.ManagedDataAccess.Core` (`23.26.200`), `Dapper` (`2.1.66`), `Microsoft.Data.SqlClient` (`6.1.1`) |
| API & Documentação | `Swashbuckle.AspNetCore` (`10.3.1`), `Scalar.AspNetCore` (`2.17.8`), `Asp.Versioning.Mvc.ApiExplorer` (`10.2.1`) |
| Validação & Mapeamento | `FluentValidation` (`11.2.2`), `AutoMapper` (`15.1.4`) |
| Observabilidade & Resiliência | `Serilog.AspNetCore` (`8.0.3`) + Sinks (`Console`, `File`, `EventLog`, `MSSqlServer`), `OpenTelemetry.*` (`1.11.x` / `1.15.3`), `Microsoft.Extensions.Http.Resilience` (`10.1.0`), `Polly.Core` (`8.4.2`), `AspNetCore.HealthChecks.SqlServer` (`9.0.0`) |
| Background Jobs | `Hangfire.AspNetCore` e `Hangfire.SqlServer` (`1.8.25`) |
| Segurança | `Microsoft.AspNetCore.Identity.EntityFrameworkCore` (`10.0.7`), `Microsoft.AspNetCore.Authentication.JwtBearer` (`10.0.7`), `System.DirectoryServices.AccountManagement` (`10.0.7`) |
| Fiscal & Documentos | `Zeus.Net.NFe.NFCe` e `Zeus.Net.CTe` (`2026.5.20.1650`), `ClosedXML` (`0.105.0`), `ExcelDataReader` (`3.6.0`), `QRCoder` (`1.4.1`) |
| Testes | `xunit` (`2.4.2`), `Moq` (`4.20.72`), `Testcontainers.MsSql` (`4.3.0`), `NetArchTest.eNhancedEdition` (`1.3.7`), `BenchmarkDotNet` (`0.14.0`) |

> **Nota sobre pacotes não utilizados no startup:** `Elmah.Io.*` (`4.2.42`) consta em `SmartZ.API.csproj`, mas não está registrado em `Program.cs`.

## 3. Principais Pacotes Frontend (`WEB/package.json`)

| Categoria | Pacotes e Versões |
|---|---|
| Core Angular | `@angular/*` (`^21.2.25`), `@angular/cli` & `@angular/build` (`^21.2.28`), `typescript` (`5.9.3`), `rxjs` (`~7.8.0`) |
| UI & Visualização | `primeng` (`^21.0.0`), `@primeng/themes` (`^21.0.0`), `primeflex` (`^4.0.0`), `primeicons` (`^7.0.0`), `echarts` (`^6.1.0`), `apexcharts` (`^5.16.0`), `chart.js` (`^4.4.0`), `leaflet` (`^1.9.4`), `three` (`0.186.1`), `@fullcalendar/*` (`^6.x`) |
| Comunicação & Auth | `@microsoft/signalr` (`^10.0.0`), `@azure/msal-browser` (`^5.27.0`), `crypto-js` (`^4.2.0`) |
| i18n & Segurança HTML | `@jsverse/transloco` (`^8.2.1`), `markdown-it` (`^14.1.1`), `dompurify` (`^3.4.0`) |
| Testes & Qualidade | `vitest` (`^4.1.4`), `@testing-library/angular` (`^19.2.1`), `cypress` (`^15.13.1`), `@stryker-mutator/core` (`^9.6.1`), `eslint` (`^9.0.0`), `angular-eslint` (`^21.3.0`), `storybook` (`^10.4.6`) |
