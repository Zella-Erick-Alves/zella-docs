---
id: frontend-fluxos-e-desenvolvimento
title: Fluxos Angular e Guia de Desenvolvimento WEB
section: frontend
order: 4
summary: Fluxos reais de navegação, dados, Signals/RxJS, erros e guia prático passo a passo para criar novas features respeitando as diferenças entre ZELLA/WEB e ZELLA-DOCS.
tags:
  - angular
  - signals
  - rxjs
  - guia-desenvolvimento
  - interceptors
status: verified
audience: internal
sources:
  - path: WEB/src/app/app.config.ts
    note: provideZonelessChangeDetection, SelectivePreloadingStrategy e 5 HTTP interceptors
  - path: WEB/src/app/core/interceptors/error.interceptor.ts
    note: Normalização de Problem Details e fila de refresh 401
  - path: WEB/src/app/shared/base-form.component.ts
    note: Validação reativa e auto-disable de formulário por claim da rota
  - path: .agents/rules/workspace-rules.md
    note: Proibição de interface/type/enum locais em *.component.ts e *.service.ts no ZELLA
related:
  - frontend-feature-based-conceito
  - seguranca-claims-permissoes
  - engenharia-arquitetura-zella-docs
---

## Fluxos Arquiteturais Reais do Angular no ZELLA

### Fluxo de Navegação, Dados e Erros

```mermaid Fluxo de Navegação, Dados e Erros no ZELLA WEB
flowchart LR
  Router["Angular Router (HashLocation + SelectivePreloading)"] --> Guard["DefaultGuard / BaseGuard"]
  Guard --> Lazy["Lazy Feature Module"]
  Lazy --> Comp["Page / Child Component"]
  Comp --> Svc["Feature Service (BaseService)"]
  Svc --> Http["HttpClient -> 5 Interceptors (Auth/Lang/Error/Policy/Date)"]
  Http --> API["SmartZ.API"]
  API -->|"2xx { dados, notificacoes }"| Svc
  API -->|"4xx / 5xx Problem Details"| Err["errorInterceptor + ApiErrorUtils + NotificationService"]
  Svc -->|"Observable / Signal"| Comp
```

### Estado: Signals vs. RxJS no `ZELLA/WEB`

- **Onde Signals já são utilizados:** `SessionService.usuarioAtual`, `ThemeService`, `SignalrService` (`connectionState`, `groupRejoinPending`), `HeaderListagemComponent` (`computed`), e componentes mais recentes em Angular 21 zoneless.
- **Onde RxJS permanece ativo:** chamadas HTTP via `BaseService` / `HttpClient`, interceptors (`errorInterceptor`, `requestPolicyInterceptor`), resolvers e grande parte das telas CRUD existentes. **Não assuma que 100% das features utilizam exclusivamente Signals.**

## Diferenças Importantes: `ZELLA/WEB` vs. `ZELLA-DOCS`

| Convenção | `ZELLA/WEB` (Sistema Original) | `ZELLA-DOCS` (Este Portal) |
|---|---|---|
| Versão Angular & Strict | Angular `21.2.25`, `strict: false` | Angular `22`, `strict: true` |
| 3 arquivos por componente | Padrão majoritário (`.ts`/`.html`/`.scss`) | **Obrigatório via AST** (`npm run architecture:check`) |
| `interface`/`type` fora de comp/svc | **Obrigatório** (`npm run architecture:types`) | **Obrigatório via AST** (`npm run architecture:check`) |
| Localização (i18n) | **Obrigatório** Transloco 4 idiomas (`i18n:validate`) | Português técnico (sem Transloco) |
| UI Library | PrimeNG 21 + PrimeFlex | Design tokens SCSS próprios |

## Passo a Passo: Como Desenvolver uma Nova Feature

1. **Identifique o domínio proprietário** em `features/<modulo>/` (evite criar pastas globais por tipo).
2. **Crie os modelos antes dos componentes** em `features/<modulo>/models/*.model.ts` e importe com `import type`.
3. **Crie os componentes com 3 arquivos físicos** (`.ts`, `.html`, `.scss`), `standalone: true` e `ChangeDetectionStrategy.OnPush`.
4. **Crie o service da feature** responsável exclusivamente por transporte HTTP e adaptação de contrato (sem manipular DOM).
5. **Registre a rota com lazy loading** (`loadComponent` / `loadChildren`), `DefaultGuard` e `data.claims` (no `ZELLA/WEB`).
6. **Aplique controle de visibilidade/edição** via `ClaimHelperService` / `CrudFooterComponent` (lembrando que a segurança real ocorre na API).
7. **Escreva testes unitários Vitest (`*.spec.ts`)** e valide com `lint`, `architecture:types`/`architecture:check`, `i18n:validate` (no WEB) e `build`.
