---
id: backend-minimal-apis-catalogo
title: Minimal APIs — Implementação, Contratos e Guia
section: backend
order: 5
summary: Auditoria técnica das 1.430 operações Minimal API em 199 arquivos da SmartZ.API, padrão EndpointBase, binding, respostas HTTP/ProblemDetails, autorização, OpenAPI e guia de criação.
tags:
  - minimal-apis
  - endpoints
  - endpoint-base
  - problemdetails
  - openapi
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: API/SmartZ.API/Configuration/EndpointsConfig.cs
    symbol: EndpointsConfig.MapEndpoints
    note: Ponto de entrada único que registra os 14 módulos de endpoints Minimal API
  - path: API/SmartZ.API/Configuration/EndpointModuleExtensions.cs
    symbol: EndpointModuleExtensions
    note: Métodos de extensão por domínio (MapBalancaEndpoints, MapConfiguracaoEndpoints, etc.)
  - path: API/SmartZ.API/Endpoints/EndpointBase.cs
    symbol: EndpointBase
    note: Helpers padronizados de resposta (Resultado, Aceito, Ausente, Falha, Paginado, EndpointEnvelope)
  - path: API/SmartZ.API/Middleware/ApiExceptionHandler.cs
    symbol: ApiExceptionHandler
    note: Conversão global de exceções e ValidationException para RFC 7807 ProblemDetails
related:
  - backend-smartz-api
  - backend-smartz-mediator-pipeline
  - backend-transacoes-unit-of-work
  - arquitetura-classes-base-toasts-endpoints
---

## Visão geral na ZELLA

A `SmartZ.API` adota **ASP.NET Core Minimal APIs** como padrão exclusivo de exposição HTTP: foram auditadas **1.430 rotas** distribuídas em **199 arquivos** sob `API/SmartZ.API/Endpoints/` (organizados em 13 subpastas de domínio + `RelatoriosEndpoints.cs`).

> [!NOTE]
> **Coexistência com Controllers MVC:** embora `Program.cs` mantenha `app.MapControllers()`, a auditoria confirmou **0 Controllers MVC** na solução (`API/SmartZ.API/Controllers/CodigoExecucao.cs` é apenas uma classe utilitária, não um `ControllerBase`).

## Organização e registro de rotas

O registro ocorre em `Program.cs` via `app.MapEndpoints()`, que delega para `EndpointsConfig.cs` e `EndpointModuleExtensions.cs`:

- **Módulos registrados (14 grupos):** `Importacoes` (condicional a `TipoBanco == "sqlserver"`), `Balanca`, `Processos`, `Dashboards`, `Relatorios`, `Logistica`, `Documentos`, `Integracao`, `Configuracao`, `Organizacao`, `IA`, `Observability`, `Frota` e `Sistema`.
- **Route Groups e versionamento:** cada arquivo herda de `EndpointBase` e abre um grupo versionado via `app.MapGroup("/api/v1/<Recurso>").RequireAuthorization()`. Rotas evoluídas utilizam `/api/v2/` (ex.: `IntegraAgendamentoV2Endpoints`, `AgendamentoHistoricoEndpoints`, `AutorizacaoAgendamentoEndpoints`).
- **Segurança por operação:** sobre o grupo autenticado, cada endpoint declara claims via `.RequireClaimPermission("Recurso", "Acao")` (ou operador OR com tuplas adicionais) ou `.AllowAnonymous()` quando público (login, health, autoatendimento).

## Binding de parâmetros e contratos HTTP

Nas Minimal APIs da ZELLA, o ASP.NET Core injeta automaticamente:

- **Parâmetros de rota e query:** `Guid id`, `[FromQuery] int? pagina`, enums com valor padrão (`RecursoSistema`, `TipoOperacao`, `TipoFluxo`).
- **Corpo JSON:** `[FromBody]` ou binding implícito em `POST`/`PUT`.
- **Serviços via DI:** `IMediator`, `IUsuarioAPI`, `INotificador`, `IStringLocalizer<SharedResources>`, `HttpContext` e `CancellationToken`.

### Relação com o ADR de Contratos CQRS (`PROPOSED`)

Na implementação atual (`VERIFIED`), grande parte dos endpoints faz binding **diretamente para o Command** (ex.: `AtualizarFuncionalidadeEstabelecimentoCommand command`) e preenche `EstabelecimentoId` / `UsuarioId` antes de `mediator.Send(command, cancellationToken)`. A separação estrita entre Request DTO HTTP e Command de Application faz parte da proposta `ADR-PROP-ARQ-CQRS-CONTRACTS`, ainda **não aprovada nem aplicada de forma generalizada**.

## Result de Application vs Resposta HTTP

| Camada | Tipo / Mecanismo | Responsabilidade |
| --- | --- | --- |
| Application | Retorno tipado do Handler + `INotificador` | Executa o caso de uso e registra inconsistências de negócio sem conhecer HTTP. |
| Endpoint (`EndpointBase`) | `Resultado(dados, notificador)`, `Aceito(...)`, `Ausente(...)`, `Paginado(...)` | Converte o resultado de Application em `TypedResults.Ok<EndpointEnvelope<T>>` (`{ dados, notificacoes }`), `202 Accepted`, `400 Bad Request` ou `404 Not Found`. |
| Pipeline Global | `ApiExceptionHandler` + `AddProblemDetails` | Converte `ValidationException`, `UnauthorizedAccessException` e falhas inesperadas em RFC 7807 `ProblemDetails` enriquecido com `traceId` e `X-Correlation-ID`. |

## OpenAPI, Swagger e Scalar

A especificação OpenAPI é configurada em `API/SmartZ.API/Configuration/SwaggerConfig.cs` com `BearerAndHeadersOperationFilter`, agrupando automaticamente os endpoints Minimal API por tags/rotas e expondo a interface interativa (Swagger/Scalar).

## Guia prático: como criar um novo endpoint Minimal API

1. Escolha a pasta de domínio correta em `API/SmartZ.API/Endpoints/<Modulo>/` e crie uma classe `public sealed class <Recurso>Endpoints : EndpointBase`.
2. Crie um método estático `Map<Recurso>Endpoints(WebApplication app)` com `app.MapGroup("/api/v1/<Recurso>").RequireAuthorization()`.
3. Receba `IMediator`, `IUsuarioAPI`, `INotificador` e `CancellationToken` nos delegates; **nunca** acesse `SmartZDbContext` ou repositórios diretamente no endpoint.
4. Aplique `.RequireClaimPermission("<Claim>", "<Acao>")` alinhado à matriz em [Claims e Permissões](/docs/seguranca-claims-permissoes).
5. Retorne respostas via helpers de `EndpointBase` (`Resultado`, `Aceito`, `Ausente`, `Paginado`) ou `ApiProblemResults`.
6. Registre a chamada em `EndpointModuleExtensions.cs` dentro do módulo correspondente.
7. Escreva testes unitários/integração e execute `npm run docs:api:scan` no ZELLA-DOCS.
