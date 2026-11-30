---
id: backend-smartz-api
title: SmartZ.API e Pipeline HTTP
section: backend
order: 1
summary: Composição do host ASP.NET Core (.NET 10), sequência exata de 21 etapas do pipeline HTTP em Program.cs, Minimal APIs, Problem Details e OpenAPI/Scalar.
tags:
  - api
  - dotnet
  - minimal-apis
  - middleware
  - problem-details
  - openapi
status: verified
audience: internal
sources:
  - path: API/SmartZ.API/Program.cs
    symbol: Program
    note: Ordem exata dos middlewares (linhas 147-215) e registro de DI
  - path: API/SmartZ.API/Endpoints/EndpointBase.cs
    symbol: EndpointBase
    note: Envelope 2xx { dados, notificacoes } e header X-Pagination
  - path: API/SmartZ.API/Middleware/ApiExceptionHandler.cs
    symbol: ApiExceptionHandler
    note: Mapeamento RFC 9457 Problem Details para exceções de domínio, SQL e rede
  - path: API/SmartZ.API/Configuration/SwaggerConfig.cs
    symbol: MapSwaggerConfig
    note: Documentos OpenAPI v1 e v2 + Scalar UI em Development
related:
  - backend-application-cqrs
  - observabilidade-monitoramento
  - seguranca-autenticacao-autorizacao
---

## Visão Geral do Host (`SmartZ.API`)

`SmartZ.API` é o composition root da aplicação backend em **.NET 10** (`net10.0`). Todos os endpoints HTTP são **Minimal APIs** organizadas por 14 módulos em `API/SmartZ.API/Endpoints/` (198 arquivos `.cs`) herdando de `EndpointBase`.

> **Observação verificada:** Embora `app.MapControllers()` conste em `Program.cs`, a pasta `API/SmartZ.API/Controllers/` não possui controllers MVC (apenas `CodigoExecucao.cs`).

## Sequência Real do Pipeline HTTP (`Program.cs`, linhas 147–215)

A ordem abaixo foi extraída diretamente do código efetivo de `API/SmartZ.API/Program.cs`:

```mermaid Pipeline HTTP Efetivo do SmartZ.API
flowchart TD
  M1["1. UseForwardedHeaders (XForwardedFor / XForwardedProto)"] --> M2["2. UseSerilogRequestLogging (RequestId, CorrelationId, UsuarioId)"]
  M2 --> M3["3. RequestCorrelationMiddleware (X-Correlation-ID + Activity tag)"]
  M3 --> M4["4. UseLocalization (pt-BR, en-US, es-ES, fr-FR)"]
  M4 --> M5["5. UseExceptionHandler (ApiExceptionHandler -> RFC 9457)"]
  M5 --> M6["6. AspireHttpBodyCaptureMiddleware"]
  M6 --> M7["7. UseRouting"]
  M7 --> M8["8. UseCorsConfig (AllowCredentials)"]
  M8 --> M9["9. UseStatusCodePages (401/403/404/405/415 Problem Details)"]
  M9 --> M10["10. EventHandlerMiddleware (finally: PublishAsync)"]
  M10 --> M11["11. UseStaticFiles"]
  M11 --> M12["12. UseAuthentication (JwtBearer / Entra / Autoatendimento)"]
  M12 --> M13["13. TransactionExecutionContextMiddleware"]
  M13 --> M14["14. UseAuthorization (RequireClaimPermission)"]
  M14 --> M15["15. UseHangfireDashboard (/hangfire-importacoes, condicional)"]
  M15 --> M16["16. UseRateLimiter (Autenticacao / Autoatendimento / Blip)"]
  M16 --> M17["17. MapDefaultEndpoints (/health, /alive) + MapSwaggerConfig (Dev)"]
  M17 --> M18["18. MapEndpoints (14 módulos Minimal APIs) + 4 SignalR Hubs"]
```

> **Ordem normativa:** `app.UseLocalization()` está corretamente registrado **antes** de `app.UseExceptionHandler()`, garantindo que mensagens de erro e validação sejam traduzidas conforme `Accept-Language`.

## Contrato HTTP: Sucesso (2xx) vs. Erro (RFC 9457)

- **Respostas 2xx (`EndpointBase.Resultado`):** preservam o envelope `{ "dados": ..., "notificacoes": [...] }` via `EndpointEnvelope<T>` + `TypedResults`, e paginação no header `X-Pagination`.
- **Respostas de erro (`ApiExceptionHandler` + `UseStatusCodePages`):** retornam `application/problem+json` (RFC 9457) com `type: "about:blank"`, `title` localizado, `status`, `detail`, `instance`, `traceId` e `errors` (`Record<string, string[]>`):

| Código HTTP | Origem / Exceção Mapeada |
|---|---|
| `400 Bad Request` | `ValidationException` (FluentValidation), `RegraNegocioException`, `ArgumentException`, `BadHttpRequestException` |
| `401 / 403` | `UseStatusCodePages` + `CustomAuthorization` (`RequireClaimPermission`) |
| `404 Not Found` | `KeyNotFoundException`, `RecursoNaoEncontradoException` |
| `409 Conflict` | `ConflitoDeDominioException`, `DbUpdateConcurrencyException`, SQL `547` (FK), SQL `2601`/`2627` (duplicidade) |
| `429 Too Many Requests` | Rate Limiters (`Autenticacao` 10/min, `AutoatendimentoResgate` 10/min, `AutoatendimentoIntegracaoBlip` 30/min por IP) |
| `500 / 502 / 504` | Erro interno seguro (`500`), `HttpRequestException` (`502`), `TimeoutException`/`OperationCanceledException` (`504`) |

> **Lacuna registrada (`docs/architecture/problem-details.md`):** os mapeamentos globais de SQL `2601`/`2627`, `502` e `504` ainda não possuem suíte automatizada focada executada e registrada.

## OpenAPI, Scalar e SignalR Hubs

- **OpenAPI / Scalar:** em ambiente `Development`, `SwaggerConfig` expõe `/openapi/v1.json`, `/openapi/v2.json` (com redirecionamento de `/swagger/v1|v2/swagger.json`) e interface **Scalar** (`MapScalarApiReference`).
- **Hubs SignalR ativos (4):** `/hub/notificacao` (`NotificacaoHub`), `/hubs/central-importacoes` (`CentralImportacoesHub`, apenas `sqlserver`), `/hubs/digital-twin` (`DigitalTwinHub`) e `/hubs/importacao-regra-codif` (`ImportacaoRegraCodifHub`).
- **Hubs inativos no repositório (sem `MapHub`):** `ImportacaoOrdensRecebimentoVagaoHub.cs` e `ImportacaoProducaoLeveduraHub.cs`.

Consulte também o [Catálogo Interativo de Endpoints](/explorar/endpoints) para explorar os 14 módulos de Minimal APIs.
