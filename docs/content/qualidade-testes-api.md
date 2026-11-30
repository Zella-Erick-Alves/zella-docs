---
id: qualidade-testes-api
title: Catálogo Detalhado de Testes da API (.NET 10)
section: qualidade
order: 2
summary: Explicação detalhada de todos os 6 projetos em API/Tests (UnitTests, as 21 regras de ArchitectureTests, IntegrationTests, MigrationTests, PerformanceTests e ImportacaoWorkerHarness).
tags:
  - testes-api
  - xunit
  - netarchtest
  - testcontainers
  - benchmarkdotnet
status: verified
audience: internal
sources:
  - path: API/Scripts/Test-SmartZ.ps1
    note: Orquestrador oficial de execução das 4 suítes VSTest
  - path: API/Tests/SmartZ.UnitTests/SmartZ.UnitTests.csproj
    note: 378 arquivos (incluindo 17 entradas <Compile Remove> legadas)
  - path: API/Tests/SmartZ.ArchitectureTests/
    note: 4 arquivos com 21 regras arquiteturais automatizadas
  - path: API/Tests/SmartZ.IntegrationTests/IntegrationTestWebAppFactory.cs
    symbol: IntegrationTestWebAppFactory
    note: WebApplicationFactory + Testcontainers.MsSql SQL Server 2022
  - path: API/Tests/SmartZ.MigrationTests/
    note: 30 arquivos cobrindo migrations SQL/Oracle, leitores Excel, Hangfire e recovery
  - path: API/Tests/SmartZ.PerformanceTests/MediatorPipelineBenchmark.cs
    note: BenchmarkDotNet do pipeline SmartZ.Mediator
related:
  - qualidade-estrategia-testes
  - qualidade-testes-web
---

## 1. `SmartZ.UnitTests` (378 arquivos `.cs` — xUnit + Moq)

Testes unitários puros sem Docker, cobrindo `CommandHandler`, `QueryHandler`, `FluentValidation` (110 arquivos), `AutoMapper` (164 arquivos), domínio, behaviors e contratos:

- **`Common/` (7):** cache do `SmartZDbContext`, `LoggingBehaviorTests`, `EmailTemplateBuilderTests` e 4 suítes de `TransactionAbstractions`.
- **`Domain/` (7):** `OrdemPesagemTests`, `CnpjAlfanumericoTests`, `ContratoTests`, `MaterialTests`, `UnidadeMedidaConversorTests`, `UnidadeMedidaTests`, `MotoristaTests`.
- **`Observability/` (4):** `HealthChecksConfigTests`, `ObservabilityHealthResponseContractTests`, `ServerMetricsServiceTests`, `TracingBehaviorTests`.
- **`Features/` (358 em 16 áreas):** `Configuracao` (87), `Logistica` (78), `Processos` (40), `Frota` (29), `Organizacao` (28), `Documentos` (27), `Balanca` (21), `IA` (10), `Checklists` (8), `Gestao` (8), `Integracao` (7), `Formularios` (5), `Relatorios` (4), `Importacoes` (3), `Contracts` (2), `Transporte` (1).
- **17 entradas `<Compile Remove>` no `.csproj`:** 2 arquivos legados de `Mensageria` já removidos do disco, 8 testes legados de `Processos/Etanol` e 7 de `Processos/Transbordo` excluídos da compilação.

## 2. `SmartZ.ArchitectureTests` (4 arquivos — 21 Regras Arquiteturais)

Executa com `NetArchTest.eNhancedEdition`, Reflection e análise XML dos `.csproj`:

| Arquivo | Regras Validadas |
|---|---|
| **`CqrsArchitectureTests.cs` (4)** | `ICommandHandler` não pode injetar `ILogger` no construtor; `Application` não referencia `API`; `Domain` não depende de `Application`/`API`; `Domain` não referencia `Microsoft.AspNetCore*`. |
| **`JanelaArchitectureTests.cs` (3)** | Handlers de `Janelas` não dependem de serviços legados; sem classes `*DTO` em `Features/Logistica/Janelas`; comandos de escrita (`Adicionar/Atualizar/Excluir/TrocarVaga`) implementam `ITransactionalCommand` e não expõem campos de auditoria (`TransacaoId`, `DataCriacao`, `UsuarioCriacao`, `Versao`). |
| **`StructuralArchitectureTests.cs` (3)** | `Domain` sem namespaces `SmartZ.API.*`; superfície pública de `Domain` não expõe tipos EF Core (exceto allowlist exata de 3 métodos `IniciarTransacao` legados); grafo `<ProjectReference>` dos projetos de produção sem ciclos (DFS). |
| **`TransactionAbstractionsArchitectureTests.cs` (11)** | `IRepository<>` não declara `BeginTransactionAsync`; `SmartZ.TransactionAbstractions` sem referências a `SmartZ.*`/EF/ASP.NET/SqlClient/Oracle/Hangfire; `Data` não referencia `Application`; `EfCoreTransactionExecutor` registrado como `Scoped`; `TransactionExecutionContext` não expõe `HttpContext`/`ClaimsPrincipal`/`BearerToken`; `AddApplication()` registra um único `TransactionBehavior<,>` usando `ITransactionExecutor`. |

## 3. `SmartZ.IntegrationTests` (89 arquivos — `WebApplicationFactory` + Testcontainers SQL Server 2022)

A fixture compartilhada `IntegrationTestWebAppFactory` sobe um container efêmero `mcr.microsoft.com/mssql/server:2022-latest`, executa `EnsureCreatedAsync()`, desabilita `Hangfire` e remove workers de background para garantir determinismo.

- **Problem Details & Exceções (5 arquivos / 24 testes):** RFC 9457 em 400/401/403/404/429, FluentValidation, concorrência e ausência de vazamento de detalhes internos de banco.
- **OpenAPI (1 arquivo / 3 testes):** descoberta de `/openapi/v1.json` e `/openapi/v2.json`, esquema Bearer e rotas anônimas.
- **Transações & Paridade de Dashboard (4 arquivos / 71 testes):** validação antes da transação, dispatch nested, adiamento de notificações até commit raiz, `TransactionExecutionContext` via HTTP e paridade transacional de dashboards.
- **Observabilidade (2 arquivos / 4 testes):** persistência de `CorrelationId` na coluna SQL de logs e isolamento entre liveness/readiness (503 em dependência degradada).
- **Performance (2 arquivos):** medição HTTP + SQL de relatórios de Agendamento e Pesagem + shape-fingerprinting QA.
- **Features (68 arquivos em 10 áreas):** pares `*EndpointIntegrationTests` + `*MediatorIntegrationTests` em `Organizacao` (18), `Configuracao` (14), `Logistica` (14), `Gestao` (6), `IA` (4), `Balanca` (3), `Frota` (3), `Relatorios` (3), `Processos` (2) e `Integracao` (1).

## 4. `SmartZ.MigrationTests` (30 arquivos — Paralelismo Desabilitado)

Copia planilhas reais de `docs/imports/*.xlsx` para validar:

- **Migrations SQL Server (Testcontainers):** `MigrationTests` (aplica todas as migrations sobre baseline legado), `ImportacaoMigrationIsolationTests` (aplica/reverte C1 e C2 verificando `Importacao*`, `varbinary(max)`, `rowversion`, índices e leases) e `UsuariosEmailUnicoMigrationSqlTests`.
- **Mapeamento Design-Time SQL Server & Oracle (sem Oracle ao vivo):** `ImportacaoPersistenceMappingTests` (confirma que Oracle ignora `Importacao*` e `TicketImpressaoCampo`) e `UnidadeMedidaPersistenceMappingTests` (`decimal(28,12)` / `NUMBER(28,12)`).
- **Leitores de Planilha Excel (6 arquivos, ClosedXML, sem BD):** CategoriasEquipamento, Equipamentos, Fornecedores, Materiais, Motoristas e Usuários.
- **Processadores SQL, Criptografia, E2E e Hangfire:** testes completos de ingestão, `ImportacaoHangfireConfigTests` (bloqueia Hangfire em Oracle e exige `SmartzAdm` no dashboard) e teste de resiliência `G43B_WorkerInterrompido_DeveRetomarAposLeaseSemDuplicar`.

## 5. Projetos Auxiliares (Fora do `Test-SmartZ.ps1`)

- **`SmartZ.PerformanceTests` (`MediatorPipelineBenchmark.cs`):** microbenchmark com **BenchmarkDotNet** (`[MemoryDiagnoser]`) medindo vazão e alocações de `IMediator.Send` pelos 4 behaviors. Execução: `dotnet run -c Release --project API/Tests/SmartZ.PerformanceTests/SmartZ.PerformanceTests.csproj`.
- **`SmartZ.ImportacaoWorkerHarness` (`Program.cs`):** executável console com interceptors de injeção de falha (`PauseBeforeFirstBatchInterceptor` / `PauseAfterFirstBatchInterceptor`) disparado como processo filho pelo `SmartZ.MigrationTests` para simular queda abrupta de worker Hangfire e provar retomada após expiração de lease sem duplicar registros.
