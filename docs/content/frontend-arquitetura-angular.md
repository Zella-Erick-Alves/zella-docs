---
id: frontend-arquitetura-angular
title: Arquitetura Frontend Angular
section: frontend
order: 1
summary: Estrutura feature-first do WEB (Angular 21.2.25 zoneless), bootstrap, interceptors, guards, Transloco, PrimeNG 21, SignalR e convenções.
tags:
  - angular
  - frontend
  - signals
  - transloco
  - primeng
  - signalr
status: verified
audience: internal
sources:
  - path: WEB/package.json
    note: Dependências, versão Angular 21.2.25 e scripts
  - path: WEB/src/app/app.config.ts
    note: provideZonelessChangeDetection, interceptors, Transloco e PrimeNG SmartzPreset
  - path: WEB/src/app/app.routes.ts
    note: Roteamento principal com hash location e lazy loading
  - path: WEB/src/app/core/interceptors/error.interceptor.ts
    note: Tratamento global de erros, Problem Details e fila de refresh 401
  - path: WEB/src/app/shared/services/signalr.service.ts
    note: Cliente SignalR com Signals e reconexão exponencial
related:
  - frontend-features-catalogo
  - observabilidade-monitoramento
  - seguranca-autenticacao-autorizacao
---

## Stack e Configuração Principal

- **Framework:** Angular `^21.2.25` (Standalone Components + `provideZonelessChangeDetection()`), TypeScript `5.9.3`, RxJS `~7.8.0`.
- **Builder:** `@angular/build:application` com saída em `dist/smartzweb` e configurações `development`, `debug`, `production`, `prod`, `stg` e `performanceLocal`.
- **UI e Visualização:** PrimeNG `^21.0.0` (`SmartzPreset` derivado de `Aura` com escala primária laranja e `darkModeSelector: '.dark'`), PrimeFlex 4, PrimeIcons 7, ECharts, ApexCharts, Chart.js, Leaflet, Three.js (Digital Twin) e FullCalendar.
- **Localização (i18n):** `@jsverse/transloco` `^8.2.1` com 4 idiomas obrigatórios (`pt`, `en`, `es`, `fr`) carregados de `WEB/public/i18n/{lang}.json` e validados por `npm --prefix WEB run i18n:validate`.

## Organização de Pastas (`WEB/src/app/`)

| Pasta | Responsabilidade |
|---|---|
| `core/` | Infraestrutura transversal: `GlobalErrorHandler`, `BaseGuard`, `DefaultGuard`, 5 HTTP interceptors, `RequestPolicyContext`, `TranslocoHttpLoader`, `SelectivePreloadingStrategy` e setup Vitest. |
| `shared/` | 40 pastas de componentes reutilizáveis (`smz-*`, gráficos, modais, `campo-dinamico`), 17 services compartilhados (`SessionService`, `SignalrService`, `ThemeService`, `BaseService`, `ZecaAccessTicketService`), `shared/chat/` (host ZECA + autoatendimento) e `shared/layout/` (shell autenticado). |
| `features/` | 11 módulos funcionais isolados por domínio com rotas lazy-loaded, modelos locais e specs Vitest. |

> **Regra normativa de tipagem (`.agents/rules/workspace-rules.md`):** arquivos `*.component.ts` e `*.service.ts` **não** podem declarar `interface`, `type` ou `enum` localmente — tipos devem residir em `models/` da feature ou `shared/model/`, validados automaticamente por `npm --prefix WEB run architecture:types`.

## Bootstrap, Roteamento e Cadeia de Interceptors

Em `WEB/src/app/app.config.ts`:

1. **`provideAppInitializer`:** restaura o tema (`ThemeService`), ignora autenticação em `#/autoatendimento/`, e nas demais rotas chama `GET /api/v1/Autenticacao/me` (`withCredentials: true`) para hidratar `SessionService`, imagens do sistema e menu do usuário.
2. **Router:** `withHashLocation()`, `withComponentInputBinding()` e `SelectivePreloadingStrategy` (pré-carrega rotas com `data.preload === true`: `dashboard` e `balanca`).
3. **Cadeia exata de HTTP Interceptors:**

```mermaid Cadeia de Interceptors HTTP no ZELLA WEB
flowchart LR
  Req["HttpRequest"] --> Auth["1. authInterceptor (withCredentials: true)"]
  Auth --> Lang["2. languageInterceptor (Accept-Language)"]
  Lang --> Err["3. errorInterceptor (401 refresh queue / Problem Details / 403 / 5xx)"]
  Err --> Policy["4. requestPolicyInterceptor (timeout 30s + retry seguro)"]
  Policy --> Date["5. dateFormatInterceptor (ISO-8601 -> Date)"]
  Date --> API["SmartZ.API"]
```

## Estado, Sinais, SignalR e Erros

- **Estado reativo:** `SessionService` (`usuarioAtual`), `ThemeService` (`localStorage` + classe `.dark` em `<html>`) e `SignalrService` (`connectionState`, `groupRejoinPending`) usam **Angular Signals**.
- **SignalR:** conecta via WebSockets (`withCredentials: true`) ao hub `${UrlAPI}/hub/notificacao` com reconexão `[0, 2000, 10000, 30000, 60000]` e reentrada automática em grupos. Ao navegar para `/autenticacao`, um resolver desconecta o SignalR.
- **Tratamento de erros e CorrelationId:** `ApiErrorUtils.parse(err)` normaliza respostas RFC 9457 (`application/problem+json`) e extrai `correlationId`/`traceId` do corpo ou do header `X-Correlation-ID` para exibição em toasts 5xx. **Observação:** o frontend ainda não envia `X-Correlation-ID` pró-ativamente em requisições de saída.
- **Temas e Acessibilidade:** `WEB/src/styles/` inclui `_dark-theme.scss`, `_high-contrast.scss` (`html[class*='hc-']`), escala de texto `--text-scale`, suporte a `prefers-reduced-motion` e integração VLibras.
