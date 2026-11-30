---
id: qualidade-testes-web
title: Catálogo Detalhado de Testes do WEB (Angular 21)
section: qualidade
order: 3
summary: Detalhamento completo das camadas de teste do ZELLA WEB — Vitest (506 specs), Cypress E2E (28 specs), Cypress Component (37 specs), Stryker Mutation Testing e Storybook (51 stories).
tags:
  - testes-web
  - vitest
  - cypress
  - stryker
  - storybook
status: verified
audience: internal
sources:
  - path: WEB/vitest.angular.config.ts
    note: Runner Vitest integrado ao @angular/build:unit-test
  - path: WEB/src/app/core/vitest/test-setup.ts
    note: Setup TestBed, jest-dom e mocks de matchMedia/ResizeObserver
  - path: WEB/cypress.config.ts
    note: Configuração de E2E (28 specs) e Component Testing (37 specs) + task reportBrowserPerformance
  - path: WEB/stryker.config.json
    note: Testes de mutação em services, models e utils
  - path: WEB/.storybook/main.ts
    note: 51 stories com addon-a11y e addon-docs
related:
  - qualidade-estrategia-testes
  - qualidade-testes-api
  - frontend-i18n-acessibilidade
---

## 1. Testes Unitários — Vitest (506 `*.spec.ts`)

O `WEB/` usa `@angular/build:unit-test` com **Vitest `4.1.4`**, `@testing-library/angular` e `jsdom` (sem Karma nem Jasmine). O arquivo `WEB/src/app/core/vitest/test-setup.ts` inicializa `BrowserDynamicTestingModule`, estende `expect` com `@testing-library/jest-dom/matchers` e mocka `matchMedia` e `ResizeObserver`.

| Camada | Quantidade de Specs | Cobertura Principal |
|---|---:|---|
| `src/app/` (raiz) | 3 | `app.component`, `app.config`, `app.routes` |
| `src/app/core/` | 7 | Interceptors (4), `GlobalErrorHandler` (1), Guards (1), Transloco loader (1) |
| `src/app/shared/` | 61 | Componentes (16), Services (15), Utils (14), Chat ZECA (8), Layout (4), Pipes (4), Directives (2), Strategies (1), `BaseFormComponent` (1) |
| `src/app/features/` | 435 | `logistica` (113), `configuracao` (83), `gestao` (82), `frota` (50), `processos` (25), `organizacao` (24), `balanca` (19), `relatorios` (14), `autenticacao` (9), `documentos` (9), `checklist` (3) |

```bash
npm --prefix WEB test            # Execução única (ng test --watch=false)
npm --prefix WEB run test:cov    # Cobertura v8
npm --prefix WEB run test:ui     # Interface interativa Vitest
```

## 2. Testes E2E — Cypress (`WEB/cypress/e2e/` — 28 specs)

Configurado em `WEB/cypress.config.ts` (`baseUrl: http://localhost:4200`, viewport `1440x900`, `@cypress/code-coverage`, credenciais via `.env.local` e task customizada `reportBrowserPerformance` para métricas de navegador):

- **Jornadas principais (3):** `jornada-completa.cy.ts`, `login.cy.ts`, `routing.cy.ts`.
- **Organização (6):** `empresa`, `estabelecimento`, `grupo`, `local`, `organizacao`, `perfil-local`.
- **Logística (5):** `logistica`, `unidade-medida-real`, `planejamento/{agendamento,confirmacao-redistribuicao,janela}`.
- **Autenticação & Configuração (4):** `login`, `redefinir-senha`, `perfil-acesso`, `usuarios`.
- **Operação, ZECA & Performance (10):** `balanca/ordem-pesagem`, `chat/{zeca-error,zeca-real}`, `checklist`, `cockpit`, `fluxos`, `frota`, `gestao/cockpit`, `performance/{login-startup,residence-time-browser}`.

## 3. Testes de Componentes — Cypress (`WEB/src/**/*.cy.ts` — 37 specs)

- **36 specs** em `WEB/src/app/shared/components/` (botões, campos dinâmicos, gráficos `grafico-*`, `crud-footer`, `header-listagem`, `dropdown-lazy`, `modal-*`, `notification`, `ocorrencia`, `smz-*`).
- **1 spec de feature:** `features/configuracao/central-integracoes/central-integracoes.component.cy.ts`.

## 4. Testes de Mutação — Stryker (`WEB/stryker.config.json`)

Avalia a qualidade real das asserções unitárias usando `vitest-runner` (`coverageAnalysis: "perTest"`, `concurrency: 4`) sobre `*.service.ts`, `core/models/**` e `shared/utils/**`:

```bash
npm --prefix WEB run test:mutation          # Suíte completa
npm --prefix WEB run test:mutation:changed  # Apenas arquivos alterados desde stg
```

## 5. Storybook & Validadores de Governança

- **Storybook (51 `*.stories.ts`):** 36 stories em `shared/components/` e 15 em `features/gestao/`, com `@storybook/addon-a11y` e `@storybook/addon-docs` (`npm --prefix WEB run storybook`).
- **Validadores estáticos (`WEB/tools/`):** `lint` (ESLint + a11y), `architecture:types` (proíbe tipos locais em comp/svc), `i18n:validate` (paridade 4 idiomas) e `sdd:validate` / `sdd:metrics`.
