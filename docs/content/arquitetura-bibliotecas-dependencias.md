---
id: arquitetura-bibliotecas-dependencias
title: Catálogo de Bibliotecas e Pacotes (API e WEB)
section: arquitetura
order: 5
summary: Inventário completo das bibliotecas NuGet (.NET 10 / Directory.Packages.props) e pacotes npm (Angular 21 / WEB/package.json) usados no ZELLA e o papel prático de cada um.
tags:
  - bibliotecas
  - nuget
  - npm
  - dependencias
  - stack
status: verified
audience: internal
sources:
  - path: API/Directory.Packages.props
    note: Central Package Management com versões oficiais de todos os pacotes .NET
  - path: API/SmartZ.API/SmartZ.API.csproj
    note: Pacotes consumidos no host HTTP (incluindo Elmah.Io sem uso ativo em Program.cs)
  - path: WEB/package.json
    note: Dependências runtime e devDependencies do ZELLA WEB (smartz-web v3.0.0)
related:
  - arquitetura-dependencias
  - arquitetura-visao-geral
  - qualidade-estrategia-testes
---

## 1. Bibliotecas Backend — .NET 10 (`API/Directory.Packages.props`)

Todas as versões NuGet são centralizadas em `API/Directory.Packages.props` (`ManagePackageVersionsCentrally = true`).

### Persistência, Banco de Dados e Migrations

| Biblioteca | Versão | O que faz no ZELLA |
|---|---|---|
| `Microsoft.EntityFrameworkCore.*` (`SqlServer`, `Relational`, `Design`, `Tools`) | `10.0.7` | ORM principal sobre `SmartZDbContext`, `AuditLogInterceptor` e migrations SQL Server (`SmartZ.SqlServer.Migrations`) |
| `Oracle.EntityFrameworkCore` & `Oracle.ManagedDataAccess.Core` | `10.23.26200` / `23.26.200` | Suporte ao provider Oracle (`TipoBanco = oracle`) e `SmartZ.Oracle.Migrations` (sem validação runtime automatizada) |
| `Dapper` & `Microsoft.Data.SqlClient` | `2.1.66` / `6.1.1` | Consultas SQL diretas de alta performance em relatórios e dashboards |
| `EFCore.NamingConventions` | `6.0.0` | Padronização de nomenclatura de tabelas/colunas EF Core |

### API, Documentação, Validação e Mapeamento

| Biblioteca | Versão | O que faz no ZELLA |
|---|---|---|
| `Swashbuckle.AspNetCore` & `Scalar.AspNetCore` | `10.3.1` / `2.17.8` | Geração OpenAPI (`v1`/`v2`) e interface interativa Scalar em `Development` |
| `Asp.Versioning.Mvc.ApiExplorer` | `10.2.1` | Versionamento de rotas `/api/v1/*` e `/api/v2/*` |
| `FluentValidation` (+ `.DependencyInjectionExtensions`) | `11.2.2` | Validação declarativa de Commands/Queries executada pelo `ValidationBehavior` |
| `AutoMapper` | `15.1.4` | Mapeamento entre entidades, ViewModels e contratos na camada `Application` |

### Observabilidade, Resiliência e Background Jobs

| Biblioteca | Versão | O que faz no ZELLA |
|---|---|---|
| `Serilog.AspNetCore` + Sinks (`Console`, `File`, `EventLog`, `MSSqlServer`) | `8.0.3` | Logging estruturado com enrichers e gravação em `SMARTZ.Logs` |
| `OpenTelemetry.*` (`Extensions.Hosting`, `Exporter.OpenTelemetryProtocol`, `Instrumentation.AspNetCore/Http/Runtime`) | `1.11.x` / `1.15.3` | Logs, métricas (`SmartZ.Mensageria`) e distributed tracing OTLP em `SmartZ.ServiceDefaults` |
| `Microsoft.Extensions.Http.Resilience` & `Polly.Core` | `10.1.0` / `8.4.2` | Timeouts, retry exponencial e circuit breaker nos `HttpClient` externos |
| `AspNetCore.HealthChecks.SqlServer` | `9.0.0` | Sondas de saúde SQL Server (`/health`, `/api/v1/HealthCheck`) |
| `Hangfire.AspNetCore` & `Hangfire.SqlServer` | `1.8.25` | Processamento assíncrono condicional de importações de planilhas (schema `HangFireImportacoes`, desabilitado por padrão) |
| `Aspire.Hosting` & `Aspire.Hosting.NodeJs` | `13.5.4` | Orquestração local de desenvolvimento (`SmartZ.AppHost`) subindo `smartz-api` + `smartz-frontend` |

### Segurança, Fiscal, Documentos e Scripting

| Biblioteca | Versão | O que faz no ZELLA |
|---|---|---|
| `Microsoft.AspNetCore.Identity.EntityFrameworkCore` & `Authentication.JwtBearer` | `10.0.7` | Identity (`IdentityUser`/`IdentityRole`) e autenticação JWT Bearer (`smartz.token` + Entra condicional) |
| `System.DirectoryServices.AccountManagement` | `10.0.7` | Autenticação em Active Directory (`AutenticadorDominio`) |
| `Zeus.Net.NFe.NFCe` & `Zeus.Net.CTe` | `2026.5.20.1650` | Consulta e manipulação fiscal de NF-e e CT-e junto à SEFAZ |
| `ClosedXML` & `ExcelDataReader` | `0.105.0` / `3.6.0` | Geração/exportação e leitura de planilhas `.xlsx`/`.xls` |
| `QRCoder` | `1.4.1` | Geração de QR Codes para comprovantes/tickets |
| `Microsoft.CodeAnalysis.CSharp.Scripting` | `5.0.0` | Avaliação dinâmica de expressões/regras C# (`CodigoExecucao.cs`) |
| `Elmah.Io.*` *(inativo)* | `4.2.42` | Referenciado em `SmartZ.API.csproj`, porém `LoggerConfig.cs` não é invocado em `Program.cs` |

### Testes Backend

| Biblioteca | Versão | O que faz no ZELLA |
|---|---|---|
| `xunit` & `xunit.runner.visualstudio` | `2.4.2` / `2.4.5` | Framework único de testes backend (sem NUnit nem FluentAssertions) |
| `Moq` | `4.20.72` | Mocks de interfaces em `SmartZ.UnitTests` e `SmartZ.MigrationTests` |
| `Testcontainers.MsSql` & `Microsoft.AspNetCore.Mvc.Testing` | `4.3.0` / `10.0.7` | Containers efêmeros SQL Server + `WebApplicationFactory` para `IntegrationTests` e `MigrationTests` |
| `NetArchTest.eNhancedEdition` | `1.3.7` | Validação automatizada de regras arquiteturais em `SmartZ.ArchitectureTests` |
| `BenchmarkDotNet` | `0.14.0` | Microbenchmarks do pipeline Mediator em `SmartZ.PerformanceTests` |

---

## 2. Bibliotecas Frontend — Angular 21 (`WEB/package.json`)

### Framework, UI e Visualização

| Biblioteca | Versão | O que faz no ZELLA WEB |
|---|---|---|
| `@angular/*` & `@angular/cdk` | `^21.2.25` / `^21.2.0` | Framework SPA standalone com `provideZonelessChangeDetection()` |
| `primeng`, `@primeng/themes`, `primeflex`, `primeicons` | `^21.0.0` / `^4.0.0` / `^7.0.0` | Biblioteca de componentes UI (`SmartzPreset` baseado em Aura), grid utilitário e ícones |
| `@fortawesome/fontawesome-free` | `^6.7.0` | Ícones complementares |
| `echarts` / `ngx-echarts`, `apexcharts` / `ng-apexcharts`, `chart.js` | `^6.1.0` / `^5.16.0` / `^4.4.0` | Gráficos de dashboards, Cockpit (sparkline G2G), ESG e indicadores de performance |
| `leaflet` & `@geoman-io/leaflet-geoman-free` | `^1.9.4` / `^2.20.0` | Mapa interativo e desenho de polígonos geofenced no **Digital Twin** |
| `three` | `0.186.1` | Renderização 3D auxiliar |
| `@fullcalendar/*` | `^6.x` | Calendário interativo de agendamentos |
| `quill` | `^2.0.3` | Editor rich-text (templates de mensagens/textos) |

### Comunicação, Segurança, i18n e Utilitários

| Biblioteca | Versão | O que faz no ZELLA WEB |
|---|---|---|
| `@microsoft/signalr` | `^10.0.0` | Tempo real via WebSockets (`/hub/notificacao`, `/hubs/digital-twin`, `/hubs/central-importacoes`, `/hubs/importacao-regra-codif`) |
| `@azure/msal-browser` | `^5.27.0` | Fluxo opcional de autenticação Microsoft Entra ID |
| `@jsverse/transloco` | `^8.2.1` | Internacionalização em 4 idiomas (`pt`, `en`, `es`, `fr`) |
| `markdown-it` & `dompurify` | `^14.1.1` / `^3.4.0` | Renderização sanitizada de Markdown (também reutilizado pelo `sdd-validator`) |
| `crypto-js` | `^4.2.0` | Criptografia opcional de payload de autenticação |
| `date-fns` & `ngx-mask` | `^4.1.0` / `^21.0.1` | Manipulação de datas e máscaras de entrada em formulários |
| `xlsx`, `jspdf`, `html2pdf.js`, `html2canvas`, `jszip`, `file-saver`, `angularx-qrcode` | diversas | Exportação de relatórios Excel/PDF, geração de comprovantes e QR Codes |

### Testes, Lint e Governança (`devDependencies`)

| Biblioteca | Versão | O que faz no ZELLA WEB |
|---|---|---|
| `vitest`, `@vitest/coverage-v8`, `@testing-library/angular`, `jsdom` | `^4.1.4` / `^19.2.1` | Suíte unitária (506 specs) via `@angular/build:unit-test` |
| `cypress` & `@cypress/code-coverage` | `^15.13.1` | 28 testes E2E + 37 testes de componentes Angular |
| `@stryker-mutator/core` + `vitest-runner` | `^9.6.1` | Testes de mutação em services, models e utils |
| `eslint`, `angular-eslint`, `typescript-eslint`, `prettier` | `^9.0.0` / `^21.3.0` | Análise estática, regras Angular e acessibilidade de templates |
| `storybook` / `@storybook/angular` | `^10.4.6` | Catálogo visual de componentes (51 stories + addon a11y) |
| `husky`, `lint-staged`, `@commitlint/cli` | `^8.0.0` / `^16.4.0` / `^20.5.0` | Hooks Git e validação do padrão de commit (`SMZ-123:` / `ZIA-123:`) |
