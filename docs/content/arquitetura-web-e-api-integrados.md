---
id: arquitetura-web-e-api-integrados
title: Como WEB Feature-Based e API CQRS Trabalham Juntos
section: arquitetura
order: 3
summary: Complementaridade entre Feature-Based (WEB) e CQRS (API), rastreamento ponta a ponta de OrdemPesagem e guias práticos A (leitura), B (escrita) e C (operação protegida).
tags:
  - full-stack
  - feature-based
  - cqrs
  - guias-praticos
  - ordem-pesagem
status: verified
audience: internal
sources:
  - path: WEB/src/app/features/balanca/ordem-pesagem/ordem-pesagem.routes.ts
    note: Rotas protegidas por DefaultGuard e claims OrdemPesagem:Consultar/Adicionar/Atualizar
  - path: API/SmartZ.API/Endpoints/Balanca/
    note: Minimal APIs /api/v1/OrdemPesagem com RequireClaimPermission
  - path: API/SmartZ.Application/Features/Balanca/
    note: 35 Commands, 53 Queries, 89 Handlers e isolamento por Estabelecimento
  - path: API/SmartZ.Domain/Models/Balanca/
    note: 34 arquivos de entidades de domínio da balança
related:
  - frontend-feature-based-conceito
  - backend-cqrs-conceito-e-pratica
  - seguranca-claims-permissoes
---

## Padrões Complementares, Não Concorrentes

- **Feature-Based (WEB e Application/Features)** resolve **onde organizar o código** por domínio de negócio.
- **CQRS (API / Application)** resolve **como estruturar e isolar operações** de leitura e escrita.

Um modelo TypeScript em `WEB/src/app/features/<modulo>/models/` representa o **contrato JSON HTTP** consumido pela tela — **não** presume correspondência 1:1 com uma entidade de `SmartZ.Domain` ou um `Result` interno da `Application`.

## Corte Vertical Real: `OrdemPesagem` (Módulo Balança)

```mermaid Fluxo Ponta a Ponta — Feature OrdemPesagem (WEB -> API -> Application -> Data)
sequenceDiagram
  participant R as WEB Route (/balanca/ordem-pesagem)
  participant C as OrdemPesagem Component (Angular 21)
  participant S as OrdemPesagemService (HttpClient)
  participant E as API Endpoint (/api/v1/OrdemPesagem)
  participant M as SmartZ.Mediator (Behaviors)
  participant H as Command/Query Handler + Escopo Estabelecimento
  participant D as SmartZDbContext / SQL Server

  R->>C: DefaultGuard valida OrdemPesagem:Consultar + ObterMenu
  C->>S: Chama operação HTTP (cookie smartz.token)
  S->>E: GET/POST /api/v1/OrdemPesagem
  E->>E: RequireClaimPermission("OrdemPesagem", ...)
  E->>M: Send(Command ou Query, ct)
  M->>H: Tracing -> Logging -> Validation -> Transaction
  H->>D: Valida TodosEstabelecimentos / Estabelecimentos + persiste/consulta
  D-->>E: Resultado + AuditLogInterceptor
  E-->>S: 2xx { dados, notificacoes } ou RFC 9457 Problem Details
  S-->>C: Atualiza UI / Feedback traduzido (Transloco)
```

## Guias Práticos de Implementação (Exemplos Didáticos)

> Os passos abaixo consolidam o fluxo real exigido pelas regras do ZELLA para novas entregas.

### Guia A — Nova Página de Leitura (Query)

1. **Backend:** crie `<Operacao>Query : IQuery<TResult>` e `<Operacao>QueryHandler` em `API/SmartZ.Application/Features/<Modulo>/...`, aplicando `EscopoVisualizacaoUsuario` quando houver filtro por estabelecimento.
2. **Endpoint:** mapeie `group.MapGet(...)` em `API/SmartZ.API/Endpoints/<Modulo>/` com `.RequireClaimPermission("<Recurso>", "Consultar")`, retornando `Resultado(...)`.
3. **Frontend:** crie modelo em `features/<modulo>/models/`, service HTTP, página com 3 arquivos (`.ts`/`.html`/`.scss`) e rota lazy-loaded com `DefaultGuard` + `data.claims`.
4. **Testes:** teste unitário do QueryHandler (xUnit), integração HTTP (`WebApplicationFactory` + Testcontainers) e spec Vitest no WEB.

### Guia B — Nova Operação de Escrita (Command)

1. **Backend:** crie `<Operacao>Command : ICommand<TResult>, ITransactionalCommand`, `<Operacao>CommandValidator` (FluentValidation com `IStringLocalizer<SharedResources>`) e Handler em `SmartZ.Application/Features/<Modulo>/`.
2. **Persistência:** use repositórios sobre `SmartZDbContext` (sem criar `IUnitOfWork`); o `TransactionBehavior` gerencia commit/rollback e auditoria.
3. **Frontend:** formulário reativo herdando/validando permissões, tratamento de `Problem Details` via `errorInterceptor` e feedback traduzido nos 4 idiomas (`pt`, `en`, `es`, `fr`).

### Guia C — Nova Funcionalidade Protegida

1. **Defina ou reutilize a claim** (`ClaimPerfilAcesso` / seeding `CarregaPerfilAcessoADM`).
2. **Proteja a API primeiro:** `.RequireAuthorization()` + `.RequireClaimPermission(...)` (ou `.RequireExactClaimPermission(...)`) + validação de estabelecimento no Handler.
3. **Ajuste a UX no WEB:** `DefaultGuard` + `data.claims` na rota e `ClaimHelperService` (`validarClaims` / `CrudFooterComponent`) para ocultar ou desabilitar ações.
4. **Atualize a rastreabilidade no `ZELLA-DOCS`:** execute `npm run docs:auth:scan && npm run docs:auth:validate && npm run docs:auth:report`.
