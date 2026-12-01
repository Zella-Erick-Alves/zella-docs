---
id: arquitetura-interceptors-guards-middlewares
title: Interceptors, Guards, Middlewares e Filters (WEB e API)
section: arquitetura
order: 7
summary: Inventário completo e ordem real de execução de todos os interceptors, guards, resolvers, middlewares, endpoint filters, EF Core interceptors e DelegatingHandlers no ZELLA.
tags:
  - interceptors
  - guards
  - middlewares
  - filters
  - pipeline
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: WEB/src/app/app.config.ts
    symbol: appConfig
    note: Ordem exata dos 5 HTTP interceptors, GlobalErrorHandler e SelectivePreloadingStrategy
  - path: API/SmartZ.API/Program.cs
    symbol: Program
    note: Pipeline HTTP completo da SmartZ.API e ordem dos middlewares
  - path: API/SmartZ.Data/Interceptors/AuditLogInterceptor.cs
    symbol: AuditLogInterceptor
    note: Interceptor EF Core de auditoria de entidades
related:
  - frontend-arquitetura-angular
  - backend-smartz-api
  - seguranca-autenticacao-autorizacao
---

## Visão geral dos pipelines

Tanto o frontend Angular (`WEB`) quanto o backend ASP.NET Core (`API`) processam cada requisição através de cadeias determinísticas de componentes transversais. Esta página consolida **100% dos interceptors, guards, strategies, middlewares, filters e handlers** verificados diretamente em `WEB/src/app/app.config.ts` e `API/SmartZ.API/Program.cs`.

```mermaid
flowchart LR
  subgraph WEB["Pipeline Angular (WEB)"]
    G["Route Guards"] --> I1["authInterceptor"]
    I1 --> I2["languageInterceptor"]
    I2 --> I3["errorInterceptor"]
    I3 --> I4["requestPolicyInterceptor"]
    I4 --> I5["dateFormatInterceptor"]
  end
  subgraph API["Pipeline ASP.NET Core (API)"]
    M1["ForwardedHeaders + SerilogRequestLogging"] --> M2["RequestCorrelationMiddleware"]
    M2 --> M3["Localization + ExceptionHandler"]
    M3 --> M4["AspireHttpBodyCapture + Routing + CORS"]
    M4 --> M5["EventHandlerMiddleware"]
    M5 --> M6["Authentication + TransactionExecutionContext + Authorization"]
    M6 --> M7["RateLimiter + Endpoint Filters + Minimal API"]
  end
  I5 --> M1
```

## Frontend WEB — HTTP Interceptors (ordem real)

Registrados em `WEB/src/app/app.config.ts` via `provideHttpClient(withInterceptors([...]))`:

| Ordem | Arquivo | Responsabilidade |
| --- | --- | --- |
| 1 | `WEB/src/app/core/interceptors/auth.interceptor.ts` | Garante credenciais (`withCredentials`) e tratamento de sessão/autenticação nas chamadas à API. |
| 2 | `WEB/src/app/core/interceptors/language.interceptor.ts` | Injeta o cabeçalho `Accept-Language` conforme idioma ativo no Transloco (`pt`, `en`, `es`, `fr`). |
| 3 | `WEB/src/app/core/interceptors/error.interceptor.ts` | Centraliza tratamento de erros HTTP (`401`, `403`, `400`, `500`), parse de `ProblemDetails` e disparo de toasts/redirecionamentos. |
| 4 | `WEB/src/app/core/interceptors/request-policy.interceptor.ts` | Aplica políticas transversais de requisição (timeouts, headers e regras de política HTTP). |
| 5 | `WEB/src/app/core/interceptors/date.interceptor.ts` | Normaliza serialização e formatação de datas nas requisições e respostas HTTP. |

## Frontend WEB — Guards, Strategies e Resolvers

### Route Guards

| Guard | Caminho | Responsabilidade |
| --- | --- | --- |
| `BaseGuard` | `WEB/src/app/core/guards/base.guard.ts` | Classe/base compartilhada para avaliação de acesso e redirecionamento. |
| `DefaultGuard` | `WEB/src/app/core/guards/default.guard.ts` | Guard principal que valida autenticação e `data.claims` (`ClaimPerfilAcesso`) nas rotas protegidas. |
| `MonitoramentoCentralGuard` | `WEB/src/app/features/configuracao/monitoramento/guards/monitoramento-central.guard.ts` | Restringe o acesso à Central de Monitoramento Técnico. |
| `ImportacoesAcessoGuard` | `WEB/src/app/features/documentos/guards/importacoes-acesso.guard.ts` | Controla acesso às rotas de importações em lote conforme permissões e habilitação. |
| `DashboardMenuGuard` | `WEB/src/app/features/gestao/dashboard-geral/guards/dashboard-menu.guard.ts` | Valida acesso aos painéis do Dashboard Geral conforme perfil/menu autorizado. |

### Preloading, ErrorHandler e Resolvers

- **`SelectivePreloadingStrategy`** (`WEB/src/app/core/routing/selective-preloading.strategy.ts`): pré-carrega módulos/rotas lazy selecionados conforme metadados da rota.
- **`GlobalErrorHandler`** (`WEB/src/app/core/errors/global-error-handler.ts`): captura exceções não tratadas da aplicação Angular.
- **`FluxoStrategy`** (`WEB/src/app/shared/strategies/fluxo-strategy.ts`): estratégia de comportamento de fluxo operacional.
- **Resolvers de dados** (`WEB/src/app/shared/utils/resolvers/*.ts`): 47 resolvers utilitários pré-carregam entidades auxiliares (estabelecimentos, materiais, motoristas, equipamentos, dashboards, menus e imagens) antes da ativação de rotas legadas/operacionais.

## Backend API — Middlewares (ordem real em `Program.cs`)

| Ordem | Middleware | Arquivo / Origem | Responsabilidade |
| --- | --- | --- | --- |
| 1 | `UseForwardedHeaders` | ASP.NET Core | Propaga `X-Forwarded-For` e `X-Forwarded-Proto` atrás de proxy reverso. |
| 2 | `UseSerilogRequestLogging` | Serilog | Registra log estruturado por request com `RequestId`, `CorrelationId`, `UsuarioId` e latência. |
| 3 | `RequestCorrelationMiddleware` | `API/SmartZ.API/Infrastructure/Execution/RequestCorrelationMiddleware.cs` | Garante e propaga o cabeçalho `X-Correlation-ID` em toda a requisição. |
| 4 | `UseLocalization` | `API/SmartZ.API/Configuration/LocalizationConfig.cs` | Resolve cultura (`pt-BR`, `en`, `es`, `fr`) para `IStringLocalizer<SharedResources>`. |
| 5 | `UseExceptionHandler` (`ApiExceptionHandler`) | `API/SmartZ.API/Middleware/ApiExceptionHandler.cs` | Converte exceções não tratadas e `ValidationException` em RFC 7807 `ProblemDetails`. |
| 6 | `AspireHttpBodyCaptureMiddleware` | `API/SmartZ.API/Middleware/AspireHttpBodyCaptureMiddleware.cs` | Captura corpos HTTP em diagnósticos Aspire quando `Aspire:CaptureHttpBodies` está ativo. |
| 7 | `UseRouting` + `UseCorsConfig` + `UseStatusCodePages` | ASP.NET Core | Roteamento, CORS por ambiente e respostas padronizadas para códigos de erro. |
| 8 | `EventHandlerMiddleware` | `API/SmartZ.API/Middleware/EventHandlerMiddleware.cs` | Integra despacho de eventos de requisição/sistema no pipeline HTTP. |
| 9 | `UseStaticFiles` + `UseAuthentication` | ASP.NET Core | Arquivos estáticos e validação JWT / Cookie / Autoatendimento. |
| 10 | `TransactionExecutionContextMiddleware` | `API/SmartZ.API/Infrastructure/Execution/TransactionExecutionContextMiddleware.cs` | Popula `ITransactionExecutionContextAccessor` com identidade, origem `Http`, `SessionId`, `CorrelationId` e `TraceId`. |
| 11 | `UseAuthorization` + `UseHangfireDashboard` + `UseRateLimiter` | ASP.NET Core / Hangfire | Autorização por claims, dashboard condicional (`/hangfire-importacoes`) e rate limiting (`Autenticacao`, `AutoatendimentoResgate`, `AutoatendimentoIntegracaoBlip`). |
| Auxiliar | `SwaggerAuthorizedMiddleware` | `API/SmartZ.API/Middleware/SwaggerAuthorizedMiddleware.cs` | Protege acesso à interface OpenAPI/Swagger quando configurado. |

## Backend API — Filters, EF Interceptors e DelegatingHandlers

| Categoria | Componente | Caminho | Responsabilidade |
| --- | --- | --- | --- |
| Endpoint Filter | `ClaimsEndpointFilterExtensions` / `ClaimsAuthorizationFilter` | `API/SmartZ.API/Extensions/Claims/ClaimsEndpointFilterExtensions.cs` | Valida claims declaradas via `RequireClaimPermission(...)` nas Minimal APIs (com suporte a operador OR). |
| Endpoint Filter | `ClaimsAuthorizationFilterCustom` | `API/SmartZ.API/Extensions/Claims/ClaimCustom/ClaimsAuthorizationFilterCustom.cs` | Filtro customizado de autorização por claims. |
| Endpoint Filter | `PaginationValidationFilter` | `API/SmartZ.API/Filters/PaginationValidationFilter.cs` | Valida parâmetros de paginação antes da execução do endpoint. |
| Hangfire Filter | `ImportacoesDashboardAuthorizationFilter` | `API/SmartZ.API/Infrastructure/Importacoes/ImportacoesDashboardAuthorizationFilter.cs` | Autoriza acesso ao dashboard `/hangfire-importacoes` com base nas credenciais/claims da aplicação. |
| OpenAPI Filter | `BearerAndHeadersOperationFilter` | `API/SmartZ.API/Configuration/Swagger/BearerAndHeadersOperationFilter.cs` | Injeta cabeçalhos e requisitos de segurança Bearer na especificação OpenAPI. |
| EF Core Interceptor | `AuditLogInterceptor` | `API/SmartZ.Data/Interceptors/AuditLogInterceptor.cs` | Intercepta `SaveChanges` / `SaveChangesAsync` do `SmartZDbContext` para gravar trilhas de auditoria vinculadas à `TransacaoAuditoriaAtual`. |
| HTTP DelegatingHandler | `CorrelationIdPropagationHandler` | `API/SmartZ.API/Infrastructure/Execution/CorrelationIdPropagationHandler.cs` | Registrado globalmente via `ConfigureHttpClientDefaults`; propaga `X-Correlation-ID` em todas as chamadas HTTP outbound. |
| HTTP DelegatingHandler | `BearerLoginAuthHandler` | `API/SmartZ.Data/HttpRequests/Handlers/Authentications/BearerLoginAuthHandler.cs` | Autentica dinamicamente clientes externos (`Integracao:*`) via login Bearer e renova token. |
| HTTP DelegatingHandler | `NoOpAuthHandler` | `API/SmartZ.Data/HttpRequests/Handlers/Authentications/NoOpAuthHandler.cs` | Handler neutro para clientes externos sem autenticação Bearer dinâmica. |

## Próximos passos recomendados

- Consulte o pipeline interno do Mediator em [SmartZ.Mediator e Pipeline Behaviors](/docs/backend-smartz-mediator-pipeline).
- Veja a matriz de claims e divergências em [Claims e Permissões](/docs/seguranca-claims-permissoes).
