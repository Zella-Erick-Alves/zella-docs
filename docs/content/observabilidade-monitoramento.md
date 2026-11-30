---
id: observabilidade-monitoramento
title: Observabilidade, Logging e Health Checks
section: observabilidade
order: 1
summary: Serilog estruturado, OpenTelemetry (SmartZ.ServiceDefaults), rastreio via X-Correlation-ID do WEB à API, Health Checks e lacunas observadas.
tags:
  - observabilidade
  - serilog
  - opentelemetry
  - correlation-id
  - health-checks
status: partial
audience: internal
sources:
  - path: API/SmartZ.ServiceDefaults/Extensions.cs
    symbol: ConfigureOpenTelemetry
    note: Logs, Metrics, Traces OTLP e MapDefaultEndpoints (/health, /alive)
  - path: API/SmartZ.API/Infrastructure/Execution/RequestCorrelationMiddleware.cs
    symbol: RequestCorrelationMiddleware
    note: Validação, geração e propagação de X-Correlation-ID
  - path: API/SmartZ.API/Configuration/HealthChecksConfig.cs
    note: Registro dos health checks SQLServer, DbContext, Mensageria, Memória, Licença, Armazenamento
  - path: WEB/src/app/shared/utils/api-error.utils.ts
    symbol: ApiErrorUtils
    note: Extração de correlationId/traceId no frontend para exibição em erros 5xx
related:
  - backend-smartz-api
  - seguranca-autenticacao-autorizacao
---

## Logging Estruturado (Serilog)

Configurado em `API/SmartZ.API/Program.cs` (`UseSerilog`) a partir de `appsettings*.json`:

- **Sinks ativos:** `Console` e `MSSqlServer` (gravação na tabela `SMARTZ.Logs` com coluna `CorrelationId`).
- **Enrichers:** `LogContext`, `MachineName`, `EnvironmentName`, `ProcessId`, além de `RequestId`, `CorrelationId`, `UsuarioId`, `UsuarioIp`, `RequestPath`, `Controller`, `Action` no `UseSerilogRequestLogging`.
- **Níveis de request:** `/health` e requisições abortadas em `Debug`; status `>=400` em `Warning`; demais em `Information`.
- **Auditoria CRUD separada:** `AuditLogInterceptor` grava mutações de entidades em `SMARTZ.RegistroLog` com sanitização prévia via `RegistroLogSanitizer`.
- **Observação:** `API/SmartZ.API/Configuration/LoggerConfig.cs` e os pacotes `Elmah.Io.*` existem no repositório, mas não são invocados em `Program.cs`.

## OpenTelemetry (`SmartZ.ServiceDefaults/Extensions.cs`)

- **Logs:** `AddOpenTelemetry` com `IncludeFormattedMessage` e `IncludeScopes`.
- **Métricas:** ASP.NET Core, `HttpClient`, Runtime e meter customizado `"SmartZ.Mensageria"`.
- **Tracing:** instrumentação ASP.NET Core (filtrando `/health` e `/alive`), `HttpClient`, e sources `builder.Environment.ApplicationName` + `"SmartZ.Mediator"`.
- **Exporter:** `UseOtlpExporter()` ativado automaticamente quando `OTEL_EXPORTER_OTLP_ENDPOINT` está definido.
- **Lacuna verificada:** `SmartZActivitySource.Name` (`"SmartZ.Api"`) em `API/SmartZ.API/Observability/Tracing/SmartZActivitySource.cs` **não** está inscrito em `AddSource(...)` no `ServiceDefaults`.

## Como Rastrear uma Falha do Frontend até a API (`X-Correlation-ID`)

```mermaid Rastreamento de Falha via CorrelationId e TraceId
sequenceDiagram
  participant UI as ZELLA WEB (errorInterceptor / ApiErrorUtils)
  participant MW as RequestCorrelationMiddleware
  participant Log as Serilog (SMARTZ.Logs) + OpenTelemetry
  participant Out as CorrelationIdPropagationHandler (HttpClient)

  UI->>MW: Requisição HTTP (atualmente sem header X-Correlation-ID de saída)
  MW->>MW: Valida X-Correlation-ID (<=200 chars seguros) ou usa TraceIdentifier
  MW->>Log: Push LogContext("CorrelationId") + Activity.SetTag("zella.correlation_id")
  MW->>Out: Propaga X-Correlation-ID em chamadas HTTP externas
  MW-->>UI: Retorna X-Correlation-ID no response header + traceId no Problem Details
  UI->>UI: ApiErrorUtils extrai correlationId/traceId e exibe no toast de erro 5xx
```

**Passo a passo de diagnóstico:**

1. Capture o `correlationId` / `traceId` exibido no toast de erro 5xx (ou no response header `X-Correlation-ID` do DevTools).
2. Filtre `SMARTZ.Logs` pela coluna `CorrelationId` para localizar o request HTTP, os logs do `LoggingBehavior` (`CqrsRequestName`, `CqrsExecutionId`) e exceções tratadas pelo `ApiExceptionHandler`.
3. Caso o ambiente possua collector OTLP, busque pela tag `zella.correlation_id` ou `traceId` W3C para ver spans do `SmartZ.Mediator` e chamadas `HttpClient`.

## Health Checks (Liveness & Readiness)

| Endpoint | Acesso | Verificações Executadas |
|---|---|---|
| `/alive` | Interno (`ServiceDefaults`) | Tag `live` (`self`) |
| `/health` | Interno (`ServiceDefaults`) | Todos os health checks registrados |
| `/api/v1/HealthCheck` | `AllowAnonymous` | `SQLServer`, `SmartZDbContext`, `MensageriaReadiness`, `DadosInconsistentes`, `MemoriaEmUso` (limite 1024 MB), `Licenca`, `Armazenamento` |
| `/api/v1/HealthCheck/liveness` | `AllowAnonymous` | Liveness da aplicação |
| `/api/v1/HealthCheck/readiness` | `AllowAnonymous` | Readiness (incluindo tag `readiness` / `MensageriaReadiness`) |
| `/api/v1/observability` | `AllowAnonymous` | Resumo de observabilidade (contém campos legados com nomenclatura `Mongo`, não utilizados) |
