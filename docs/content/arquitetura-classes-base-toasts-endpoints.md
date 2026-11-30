---
id: arquitetura-classes-base-toasts-endpoints
title: Classes Base, Toasts (WEB/API) e Endpoints de HealthCheck / Scalar
section: arquitetura
order: 7
summary: Explicação prática das classes genéricas (EndpointBase, RepositoryBase, BaseService, GenericService, BaseFormComponent, ListarBaseComponent), mapeamento de Toasts entre API e WEB e endpoints de HealthCheck e OpenAPI/Scalar.
tags:
  - endpoint-base
  - generic-service
  - toasts
  - healthcheck
  - swagger
  - scalar
status: verified
audience: internal
sources:
  - path: API/SmartZ.API/Endpoints/EndpointBase.cs
    symbol: EndpointBase
    note: Padronização de 2xx (EndpointEnvelope<T>) e erros RFC 9457 (Falha/Ausente/FalhaValidacao)
  - path: API/SmartZ.API/Configuration/SwaggerConfig.cs
    symbol: MapSwaggerConfig
    note: Rotas OpenAPI /openapi/v1.json, /openapi/v2.json, redirects /swagger/* e Scalar UI
  - path: API/SmartZ.API/Endpoints/Observability/HealthCheckEndpoints.cs
    note: Endpoints anônimos /api/v1/HealthCheck, /liveness, /readiness e /api/v1/observability
  - path: WEB/src/app/shared/services/base.service.ts
    symbol: BaseService
    note: Adaptação de RetornoApi (x-pagination, dados, notificacoes) e getServiceError
  - path: WEB/src/app/shared/services/generic.service.ts
    symbol: GenericService
    note: Operações CRUD e pesquisa padrão sobre /api/v1/{url}
  - path: WEB/src/app/shared/services/notification.service.ts
    symbol: NotificationService
    note: Wrapper de PrimeNG MessageService com Transloco e deduplicação via globalToastDisplayed
related:
  - backend-smartz-api
  - frontend-arquitetura-angular
  - observabilidade-monitoramento
---

## 1. Endpoints de HealthCheck, Observabilidade e OpenAPI / Scalar

### HealthChecks e Sondas (`ServiceDefaults` + `HealthCheckEndpoints.cs`)

| Método | Rota | Acesso | Ambiente | Finalidade |
|---|---|---|---|---|
| `GET` | `/alive` | Interno (`ServiceDefaults`) | Todos | Liveness básica (`self`, tag `live`) |
| `GET` | `/health` | Interno (`ServiceDefaults`) | Todos | Todos os health checks registrados |
| `GET` | `/api/v1/HealthCheck` | `AllowAnonymous` | Todos | Saúde completa (`SQLServer`, `SmartZDbContext`, `MensageriaReadiness`, `DadosInconsistentes`, `MemoriaEmUso`, `Licenca`, `Armazenamento`) |
| `GET` | `/api/v1/HealthCheck/liveness` | `AllowAnonymous` | Todos | Liveness da aplicação |
| `GET` | `/api/v1/HealthCheck/readiness` | `AllowAnonymous` | Todos | Readiness (`MensageriaReadiness` — ciclos Outbox/Disparo) |
| `GET` | `/api/v1/observability` | `AllowAnonymous` | Todos | Resumo de observabilidade da API |

### OpenAPI, Swagger e Scalar (`SwaggerConfig.cs`)

Expostos **exclusivamente em `Development`** (`app.Environment.IsDevelopment()`):

| Método | Rota | Finalidade |
|---|---|---|
| `GET` | `/scalar/v1` *(padrão `MapScalarApiReference`)* | Interface interativa **SmartZ API Hub** (tema Purple, client JS/Axios, alternância entre documentos `v1` e `v2`) |
| `GET` | `/openapi/v1.json` | Especificação OpenAPI **v1 — Principal** (operações `api/v1/*`) |
| `GET` | `/openapi/v2.json` | Especificação OpenAPI **v2 — Integrações Externas** (operações `api/v2/*`) |
| `GET` | `/swagger/v1/swagger.json` | Redirect HTTP temporário para `/openapi/v1.json` |
| `GET` | `/swagger/v2/swagger.json` | Redirect HTTP temporário para `/openapi/v2.json` |

---

## 2. Classes Genéricas e Base (API e WEB)

| Classe | Arquivo | O que faz e Quando Usar |
|---|---|---|
| **`EndpointBase`** | `API/SmartZ.API/Endpoints/EndpointBase.cs` | Classe base das Minimal APIs. `Resultado<T>(dados, notificador)` e `Aceito<T>(...)` devolvem `200`/`202` com `EndpointEnvelope<T>(dados, notificacoes)` se não houver inconsistências, ou `400 Problem Details` (`Falha`) caso `notificador.PossuiInconsistencias == true`. Também fornece `Ausente(...)` (`404` localizado via `SharedResources`) e `FalhaValidacao(...)`. |
| **`RepositoryBase<TEntity>`** | `API/SmartZ.Data/Repository/RepositoryBase.cs` | Operações EF Core comuns sobre `SmartZDbContext` sem assumir controle de transação física (`BeginTransactionAsync` foi removido por `ADR-ARQ-2026-11-UOW-01`). |
| **`BaseService`** | `WEB/src/app/shared/services/base.service.ts` | Base abstrata de services HTTP no Angular. Injeta `HttpClient`, expõe `UrlAPI`, converte `HttpResponse` em `RetornoApi` (`getData`: lê header `x-pagination`, `dados`/`itens` e `notificacoes`) e normaliza falhas em `getServiceError` via `ApiErrorUtils`. |
| **`GenericService<T extends Entity>`** | `WEB/src/app/shared/services/generic.service.ts` | Herda `BaseService` recebendo o segmento `url` (ex.: `'OrdemPesagem'`) e entrega prontos `getAll`, `get`, `post`, `put`, `delete`, `pesquisar`, `pesquisarDropDown`, `importarDados` e `consultarCep` apontando para `${UrlAPI}/api/v1/${url}`. |
| **`BaseFormComponent`** | `WEB/src/app/shared/base-form.component.ts` | Base abstrata para telas de edição/criação: faz binding de mensagens de validação reativa e **desabilita automaticamente o `FormGroup`** em `setValidationForm` se o usuário não possuir permissão (`Adicionar`/`Atualizar`) na rota. |
| **`ListarBaseComponent`** | `WEB/src/app/shared/listar-base.ts` | Base abstrata para telas de listagem: padroniza paginação, toolbar e getters `podeAdicionarNaRota`, `podeEditarNaRota` e `podeExcluirNaRota` integrados ao `ClaimHelperService`. |

---

## 3. Como os Toasts e Notificações são Mapeados (API ↔ WEB)

```mermaid Mapeamento de Notificações e Toasts entre API e WEB
sequenceDiagram
  participant H as Handler / EndpointBase (API)
  participant Int as errorInterceptor (WEB)
  participant Base as BaseService.getServiceError
  participant Notif as NotificationService (PrimeNG MessageService)

  alt Resposta 2xx (Sucesso / Aviso / Info)
    H-->>Notif: 200/202 { dados, notificacoes: [...] }
    Note over Notif: Componente chama notificationService.success/info/warn(...)
  else Erro HTTP (400 / 403 / 404 / 409 / 429 / 5xx / Timeout)
    H-->>Int: application/problem+json (RFC 9457: title, status, detail, errors, traceId)
    Int->>Int: ApiErrorUtils.parse(err) + exibe toast global (em 5xx inclui correlationId)
    Int->>Base: Propaga erro marcado com globalToastDisplayed = true
    Base-->>Notif: RetornoApi normalizado (preserva globalToastDisplayed)
    Notif->>Notif: Se globalToastDisplayed == true, ignora para evitar toast duplicado
  end
```

### Severidades do `NotificationService` (`WEB/src/app/shared/services/notification.service.ts`)

O `NotificationService` encapsula o `MessageService` do **PrimeNG**, traduzindo automaticamente os títulos via `TranslocoService`:

- `notificationService.success(msg)` → `severity: 'success'`, título `global.sucesso`
- `notificationService.warn(msg)` → `severity: 'warn'`, título `global.aviso`
- `notificationService.info(msg)` → `severity: 'info'`, título `global.informacao`
- `notificationService.error(err, fallback?)` → interpreta via `ApiErrorUtils.parse(err)`, respeita `globalToastDisplayed` (evitando duplicidade com `errorInterceptor`), escolhe fallback traduzido (`global.erroInternoComunicacao` para `>=500`, `global.erroRequisicao` para `0`/`400`/`422`) e exibe cada mensagem com `severity: 'error'` e título `global.erro`.
