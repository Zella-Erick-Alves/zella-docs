# Achados Arquiteturais e Divergências Verificadas

- **Commit analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2`
- **Data da análise:** `2026-11-30`

Este registro distingue explicitamente o **comportamento implementado no código**, **decisões aprovadas**, **propostas pendentes** e **divergências ou lacunas observadas**.

## 1. Arquitetura Verificada no Código

1. **Minimal APIs exclusivas:** Todos os endpoints HTTP em `API/SmartZ.API/Endpoints/` (198 arquivos em 14 módulos) são Minimal APIs herdando de `EndpointBase`. Apesar de `app.MapControllers()` estar no pipeline de `Program.cs`, `API/SmartZ.API/Controllers/` não contém controllers MVC (apenas `CodigoExecucao.cs`).
2. **Mediator proprietário (`SmartZ.Mediator`):** Toda a orquestração CQRS usa `SmartZ.Mediator` (sem MediatR), com behaviors em ordem exata: `TracingBehavior -> LoggingBehavior -> ValidationBehavior -> TransactionBehavior -> Handler`.
3. **Sem `IUnitOfWork`:** Por decisão aprovada (`ADR-ARQ-2026-11-UOW-01`), `SmartZDbContext` (escopado) atua como unidade de persistência EF Core e `ITransactionExecutor` (`EfCoreTransactionExecutor`) gerencia transações físicas raiz.
4. **Sem MongoDB em runtime:** A persistência ativa usa SQL Server (padrão) e suporte configurado para Oracle (`TipoBanco`). Referências a `Mongo` em `Observability/Metrics/DependencyMetricsInstruments.cs` e `ObservabilityEndpoints.cs` são apenas campos legados.
5. **Frontend Zoneless Angular 21:** `WEB/src/app/app.config.ts` usa `provideZonelessChangeDetection()`, autenticação baseada em cookie `HttpOnly` (`withCredentials: true`), interceptors encadeados e SignalR no hub `/hub/notificacao`.
6. **Outbox ativo em múltiplos fluxos:** Mensageria (`OutboxMensagem`), Rumo (`DispararEventoOutbox`) e Faturamento SAP (`SolicitacaoFaturamentoSap` / `SolicitacaoFaturamentoSapFerroviario`) possuem tabelas e workers dedicados.

## 2. Componentes Presentes no Código, mas Inativos em Runtime

| Componente | Arquivo | Evidência de Inatividade |
|---|---|---|
| `SMSSender` | `API/SmartZ.Data/External/Messaging/SMSSender.cs` | Lança `NotImplementedException` e não está registrado em DI |
| `ActiveUsersCollector`, `BusinessMetricsCollector`, `ServerMetricsCollector` | `API/SmartZ.API/Observability/Collectors/*.cs` | Herdam `BackgroundService`, mas não possuem `AddHostedService` em `SmartZ.API` |
| `ImportacaoOrdensRecebimentoVagaoHub`, `ImportacaoProducaoLeveduraHub` | `API/SmartZ.API/Hubs/*.cs` | Sem chamada `app.MapHub<...>()` em `Program.cs` |
| `IntegracaoParceirosSapEndpoints` | `API/SmartZ.API/Endpoints/Integracao/IntegracaoParceirosSapEndpoints.cs` | Não é chamado em `EndpointModuleExtensions.MapIntegracaoEndpoints` |
| `DbInicializer` | `API/SmartZ.API/Configuration/DbInicializer.cs` | `InicializeDatabase` não é invocado em `Program.cs` |
| `LoggerConfig` | `API/SmartZ.API/Configuration/LoggerConfig.cs` | Não é invocado em `Program.cs` (Serilog lê `appsettings.json`) |
| `Elmah.Io.*` | `API/SmartZ.API/SmartZ.API.csproj` | Pacote referenciado sem uso em `Program.cs` |
| `template-deploy-api.yml` | `.github/workflows/template-deploy-api.yml` | Workflow `workflow_call` não invocado por nenhum pipeline |

## 3. Divergências Documentais e Decisões Pendentes

1. **ADR de Nomenclatura CQRS e Contratos (`ADR-PROP-ARQ-CQRS-CONTRACTS`) permanece PROPOSTO (não aprovado):**
   - Arquivo: `docs/architecture/proposals/ADR-PROP-ARQ-CQRS-CONTRACTS.md`.
   - Conflito aparente: `.agents/rules/workspace-rules.md` (v2.0.0) já adotou `Contracts/V1` e `Contracts/V2` e proibiu sufixo `DTO` em tipos novos, enquanto o ADR formal de contratos gerais continua pendente de aprovação.
2. **Desvios legados na fronteira de camadas:**
   - `SmartZ.Application -> SmartZ.Data` mantida devido a `TransactionBehavior.cs`.
   - 3 endpoints legados (`IA/ChatEndpoints`, `Balanca/OrdemPesagemFerroviariaEndpoints`, `Configuracao/AutenticacaoEndpoints`) acessam repositórios diretamente (`docs/architecture/backend.md`).
   - 3 contratos legados de Etanol/Cancelamento ainda expõem `IDbContextTransaction`.
3. **ADR-PROP-TX-04 (Auditoria em Background) parcialmente bloqueado:**
   - `TransactionExecutionContext` foi implementado, mas `IUsuarioAPI`, `AuditLogInterceptor` e `Transacao` ainda dependem de `UsuarioCriacao` (Guid não anulável) e `Transacao.SessaoId` obrigatório.
4. **Drift em `.agents/README.md`:** Cita versão `1.0.0` na linha 5, enquanto `.agents/VERSION.md` e `.agents/CHANGELOG.md` estão em `2.1.0` (`2026-11-30`).
5. **ADRs aceitos não indexados:** `adr-2026-10-remove-zeca-chat-proxy.md` e `adr-2026-10-zeca-access-tickets.md` têm status `aceita`, mas não constam em `docs/architecture/decisions/README.md`.
6. **Divergência na proposta Kanban:** `docs/architecture/proposals/kanban-card-config-estabelecimento.md` informa implementação autorizada em `2026-10-19`, enquanto `docs/architecture/proposals/README.md` lista o arquivo como proposta não aprovada.
7. **Proposta `backend-strategy.md` desatualizada:** Exemplifica `MediatR` e `IUnitOfWork`, contradizendo as regras vigentes (`SmartZ.Mediator` e `ADR-ARQ-2026-11-UOW-01`).
8. **Ausência de CI geral de testes:** Os workflows em `.github/workflows/` fazem deploy IIS sem executar as suítes `Unit`, `Architecture`, `Integration`, `Migration`, `npm test` ou `npm run lint`. Além disso, há URLs de webhook do Microsoft Teams hardcoded nos 4 workflows de deploy.
9. **Runtime Oracle sem validação automatizada:** Não há fixture Oracle ativa nas suítes de integração/migração.
10. **ActivitySource não inscrito:** `SmartZActivitySource.Name` (`"SmartZ.Api"`) não está listado em `AddSource` em `SmartZ.ServiceDefaults/Extensions.cs` (que inscreve `ApplicationName` e `"SmartZ.Mediator"`).
11. **CorrelationId no Frontend:** O `WEB/` lê e exibe `X-Correlation-ID` em respostas de erro (`ApiErrorUtils`), mas não gera/envia `X-Correlation-ID` em um interceptor de requisição de saída.
