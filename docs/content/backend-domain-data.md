---
id: backend-domain-data
title: SmartZ.Domain, SmartZ.Data e Persistência
section: backend
order: 3
summary: Estrutura de Domain (26 pastas, 144 enums, Value Objects) e Data (SmartZDbContext, SQL Server/Oracle, AuditLogInterceptor, EfCoreTransactionExecutor e Outbox).
tags:
  - domain
  - data
  - ef-core
  - sql-server
  - oracle
  - unit-of-work
  - outbox
status: verified
audience: internal
sources:
  - path: API/SmartZ.Domain/SmartZ.Domain.csproj
    note: Projeto de domínio (depende apenas de SmartZ.Mediator)
  - path: API/SmartZ.Data/Context/SmartZDbContext.cs
    symbol: SmartZDbContext
    note: DbContext parcial em 6 arquivos (herda IdentityDbContext)
  - path: API/SmartZ.Data/Extensions/DbContextExtensions.cs
    symbol: RegisterDbContext
    note: Seleção de provider sqlserver/oracle e registro do AuditLogInterceptor
  - path: API/SmartZ.Data/Transaction/EfCoreTransactionExecutor.cs
    symbol: EfCoreTransactionExecutor
    note: Execução de transação física raiz e participação de comandos nested
  - path: API/SmartZ.Data/Interceptors/AuditLogInterceptor.cs
    symbol: AuditLogInterceptor
    note: Auditoria automática CRUD sanitizada via RegistroLogSanitizer
  - path: docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md
    symbol: ADR-ARQ-2026-11-UOW-01
    note: Decisão aprovada de não criar IUnitOfWork
related:
  - arquitetura-dependencias
  - backend-application-cqrs
  - integracoes-workers
---

## Camada `SmartZ.Domain`

`SmartZ.Domain` concentra o modelo de negócio e os contratos de repositório/serviço:

- **Entidades (`Models/`):** 794 arquivos `.cs` distribuídos em 26 pastas de domínio (`Validators` 152, `Logistica` 104, `Processos` 100, `Gestao` 46, `Transporte` 43, `Seguranca` 42, `Integracao` 37, `Balanca` 34, `IOT` 32, `Mensageria` 28, `ZIO` 27, `Relatorios` 26, `Sistema` 21, `TabelasAuxiliares` 19, `Organizacao` 16, `Documentos` 13, `Importacoes` 10, `Graos` 8, `DigitalTwin` 7, `Checklist` 6, `Escalation` 5, `Core` 4, entre outros).
- **Enums:** 144 arquivos `.cs` declarando `public enum`.
- **Value Objects:** `ValueObject`, `Endereco`, `PermissaoPerfilAcesso` e `AgendamentoRastreamentoResponseVO`.
- **Exceções de Domínio:** `EscalationDomainException`, `ImportacaoPossePerdidaException`, `EventoOutboxSemEntregaElegivelException`, `MensageriaDomainException`, `RegraUnidadeMedidaException`.
- **Interfaces (`Interfaces/`):** 304 arquivos (majoritariamente contratos de repositórios, serviços de domínio, clientes externos, `INotificador` e `IUsuarioAPI`).
- **Localização:** `API/SmartZ.Domain/Resources/SharedResources.{pt-BR,en-US,es-ES,fr-FR}.resx`.

## Camada `SmartZ.Data` e Persistência EF Core 10

- **DbContext único e parcial:** `SmartZDbContext : IdentityDbContext` dividido em 6 arquivos em `API/SmartZ.Data/Context/` (`SmartZDbContext.cs`, `.CentralIntegracoes.cs`, `.Importacoes.cs`, `.ImportacoesFencing.cs`, `.MensageriaEscalation.cs`, `.Processos.cs`).
- **Repositórios e Mappings:** `RepositoryBase<TEntity>`, 254 arquivos de repositórios e 234 arquivos de mapeamento Fluent API (`Mappings/`), além de uso pontual de `Dapper` (`2.1.66`).
- **Providers (`DbContextExtensions.RegisterDbContext`):**
  - **SQL Server (`TipoBanco = "sqlserver"`, padrão):** `UseSqlServer`, `CommandTimeout(300)`, `QuerySplittingBehavior.SplitQuery`, assembly `SmartZ.SqlServer.Migrations` (81 migrations), tabela de histórico `__SmartZMigrationsHistory`. **Não** usa `EnableRetryOnFailure()` (removido na Fase 3.19 para evitar replay duplicado de efeitos externos).
  - **Oracle (`TipoBanco = "oracle"`):** `UseOracle`, `CommandTimeout(300)`, assembly `SmartZ.Oracle.Migrations` (53 migrations). **Atenção:** o runtime Oracle não possui validação automatizada (sem fixture Oracle ativa).
  - **MongoDB:** **não utilizado**. Apenas campos legados com o nome `Mongo` permanecem em `DependencyMetricsInstruments.cs` e `ObservabilityEndpoints.cs`.

## Unit of Work e Fronteira Transacional (`ADR-ARQ-2026-11-UOW-01`)

Por decisão aprovada em `2026-11-05`:

- **Não existe `IUnitOfWork` no ZELLA.** `SmartZDbContext` (registrado como scoped) é a unidade de persistência do EF Core (`ChangeTracker` + `SaveChangesAsync`).
- **`EfCoreTransactionExecutor`** (`ITransactionExecutor` em `SmartZ.TransactionAbstractions`) controla o ciclo de vida da transação física raiz (`ReadCommitted` ou `Serializable`).
- **Dispatch nested:** comandos aninhados sequenciais participam da transação raiz sem abrir/commitar transações independentes e sem savepoints automáticos (`ADR-PROP-TX-03`).

```mermaid Fluxo de Persistência, Auditoria e Outbox
flowchart LR
  Cmd["Command (ITransactionalCommand)"] --> TxB["TransactionBehavior"]
  TxB --> Exec["EfCoreTransactionExecutor"]
  Exec --> Ctx["SmartZDbContext (Scoped)"]
  Ctx --> Audit["AuditLogInterceptor (SaveChangesInterceptor)"]
  Audit --> San["RegistroLogSanitizer"]
  San --> LogTbl[("SMARTZ.RegistroLog")]
  Ctx --> DomainTbl[("Tabelas de Domínio")]
  Ctx --> OutboxTbl[("OutboxMensagem / DispararEventoOutbox / SolicitacaoFaturamentoSap")]
  Exec -->|"Após Commit"| Queue["IPostCommitNotificationQueue"]
```

## Auditoria CRUD (`AuditLogInterceptor`) e Outbox

- **`AuditLogInterceptor`:** intercepta `Added`, `Modified` e `Deleted` em `Entity`, `Usuario` e `IdentityUser` (excluindo tabelas de log/sessão/transação), sanitiza payloads JSON com `RegistroLogSanitizer` e persiste em `RegistroLog` vinculado a `TransacaoAuditoriaAtual`.
- **Outbox ativo:** tabelas e repositórios dedicados existem para Mensageria (`OutboxMensagem`), Rumo (`DispararEventoOutbox`) e Faturamento SAP (`SolicitacaoFaturamentoSap` e `SolicitacaoFaturamentoSapFerroviario`). **Ressalva:** não há atomicidade distribuída global (exactly-once) para chamadas HTTP externas diretas fora desses fluxos.
- **Seedings:** `DefaultData.cs` e `ModelBuilderExtensions.cs` atuam em `OnModelCreating`. `API/SmartZ.API/Configuration/DbInicializer.cs` existe no repositório mas **não** é invocado em `Program.cs`.
