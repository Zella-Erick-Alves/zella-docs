---
id: frontend-feature-based-conceito
title: Arquitetura Feature-Based no Angular (Conceito e WEB Real)
section: frontend
order: 3
summary: Conceito de Feature-Based Architecture, trade-offs frente à organização por tipo técnico e estudo de 3 features reais do ZELLA/WEB (checklist, organizacao e logistica).
tags:
  - feature-based
  - angular
  - arquitetura
  - frontend
status: verified
audience: internal
sources:
  - path: WEB/src/app/app.routes.ts
    note: Roteamento lazy-loaded das features no shell autenticado
  - path: WEB/src/app/features/checklist/
    note: Exemplo real de feature simples (3 componentes, 0 services próprios)
  - path: WEB/src/app/features/organizacao/
    note: Exemplo real de feature CRUD (5 subfeatures, 10 componentes, 8 services, 24 specs)
  - path: WEB/src/app/features/logistica/
    note: Exemplo real de feature complexa (5 agrupamentos, 68 componentes, 37 services, 113 specs)
related:
  - frontend-arquitetura-angular
  - frontend-fluxos-e-desenvolvimento
  - arquitetura-web-e-api-integrados
---

## O que é Feature-Based Architecture?

Na **Arquitetura Feature-Based**, o código é organizado por **domínio ou capacidade funcional** (como `balanca`, `logistica`, `organizacao`), agrupando componentes, páginas, services, rotas, modelos e testes da mesma funcionalidade no mesmo diretório — em contraste com a organização por **tipo técnico** (`components/`, `services/`, `models/`, `pages/` globais).

| Critério | Organização por Tipo Técnico | Organização Feature-Based |
|---|---|---|
| Localização de mudança | Exige navegar em 4–5 pastas raiz distantes | Artefatos da funcionalidade coexistem próximos |
| Lazy loading | Difícil de particionar chunks limpos | Alinha naturalmente cada rota a um chunk lazy |
| Escalabilidade de times | Alto conflito em pastas globais | Fronteiras claras por domínio |
| Trade-offs / Limitações | Simples em apps muito pequenos | Risco de duplicação, uso indevido de `shared/`, acoplamento cruzado entre features e fragmentação excessiva |

> **Importante:** Feature-based não é universalmente superior em todo contexto — em micro-apps de poucas telas pode adicionar burocracia desnecessária. No ZELLA (`WEB/` com 11 grandes módulos e >350 componentes), a organização por domínio é essencial para manter coesão e lazy loading.

## Estrutura Real do `WEB/src/app/`

```text
WEB/src/app/
  core/       # Interceptors (auth, language, error, policy, date), BaseGuard/DefaultGuard, GlobalErrorHandler, i18n loader
  shared/     # 40 pastas de componentes reutilizáveis, 17 services (Session, SignalR, ClaimHelper, BaseService), layout/ e chat/
  features/   # 11 módulos funcionais lazy-loaded
  app.config.ts
  app.routes.ts
```

## Estudo de 3 Features Reais no `ZELLA/WEB`

### 1. Feature Simples — `checklist` (`WEB/src/app/features/checklist/`)

- **Estrutura:** 2 subfeatures (`parametros`, `filial`), **3 componentes**, **0 services dedicados**, **3 specs Vitest**.
- **Roteamento:** `checklists.routes.ts` protegido por `DefaultGuard` (inclui redirecionamento `relatorio -> /relatorios/checklist`).
- **Lição arquitetural:** features enxutas não precisam criar pastas vazias `services/` ou `models/` artificialmente.

### 2. Feature CRUD Estruturada — `organizacao` (`WEB/src/app/features/organizacao/`)

- **Estrutura:** 5 entidades (`grupo`, `empresa`, `estabelecimento`, `local`, `perfil-local`), **10 componentes**, **8 services**, **17 models/enums**, **24 specs Vitest**.
- **Padrão:** herda `ListarBaseComponent` nas telas de listagem e `BaseFormComponent` nos formulários, combinando `<app-header-listagem>` e `<app-crud-footer>` com claims por entidade (`Empresa:Consultar`, `Estabelecimento:Consultar`, etc.).

### 3. Feature Complexa Multi-Subfeature — `logistica` (`WEB/src/app/features/logistica/`)

- **Estrutura:** 5 agrupamentos de subdomínio (`entidades`, `materiais`, `planejamento`, `workflow`, `contratos`), **68 componentes**, **37 services**, **104 models/enums**, **113 specs Vitest**.
- **Destaques:** combina resolvers (`MotivoOcorrenciaResolver` em `timeline/:id`), múltiplas rotas com `DefaultGuard` + claims granulares e helpers de permissão de importação (`possuiPermissaoImportacao`).

> **Observação real (sem idealização):** embora o `WEB/` siga organização feature-based, ainda existem padrões legados coexistindo (como uso misto de RxJS e Signals, `strict: false` no `WEB/tsconfig.json`, e herança via `BaseFormComponent`/`ListarBaseComponent`).
