---
id: arquitetura-modularizacao-sistema
title: Submenu Modularização (WEB e API)
section: arquitetura
order: 8
summary: Documentação funcional e técnica completa do submenu Configuração → Modularização no ZELLA, cobrindo seus 6 subitens reais, 23 rotas API, 81 consumidores na Application e matriz de impacto.
tags:
  - modularizacao
  - funcionalidades-estabelecimento
  - central-integracoes
  - kanban
  - configuracao
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: WEB/src/app/shared/layout/app.menu.service.ts
    symbol: modularizacao
    note: Definição do submenu Configuração → Modularização com 6 itens reais
  - path: API/SmartZ.API/Endpoints/Configuracao/FuncionalidadesEstabelecimentoEndpoints.cs
    symbol: FuncionalidadesEstabelecimentoEndpoints
    note: Endpoints de leitura e atualização em lote das flags por estabelecimento
  - path: API/SmartZ.API/Endpoints/Configuracao/CentralIntegracoesEndpoints.cs
    symbol: CentralIntegracoesEndpoints
    note: Endpoints da Central de Integrações
  - path: API/SmartZ.API/Endpoints/Logistica/ConfiguracaoCardWorkflowEndpoints.cs
    symbol: ConfiguracaoCardWorkflowEndpoints
    note: Endpoints de configuração dos Cartões Kanban
related:
  - arquitetura-funcionalidades-estabelecimento
  - arquitetura-central-escalation
  - integracoes-catalogo-externo
---

## O que é a Modularização no ZELLA

No **ZELLA**, **Modularização** não se refere apenas à arquitetura de código feature-based: ela é um **submenu funcional administrativo** localizado em **Configuração → Modularização** (`WEB/src/app/shared/layout/app.menu.service.ts`, linhas 815–855). Seu objetivo é permitir que cada cliente ou estabelecimento adapte identidade visual, formulários, cartões de pátio, regras de validação e integrações externas **sem necessidade de alterar código ou recompilar a aplicação**.

> [!TIP]
> Para explorar os 6 submódulos, suas 23 rotas de API e os 81 consumidores identificados na camada `SmartZ.Application`, acesse a visão interativa em `/modulos/modularizacao`.

## Os 6 subitens reais do menu Modularização

| Subitem | Código Menu | Rota WEB | Endpoint API base | Claim | Escopo |
| --- | --- | --- | --- | --- | --- |
| **Imagens do Sistema** | `imgsys` | `/configuracao/imagens-sistema` | `/api/v1/ImagensSistema` | `ImagensSistema` | Global / Estabelecimento |
| **Campos Complementares** | `campcomp` | `/configuracao/campo-complementar` | `/api/v1/CamposComplementares` | `CampoComplementar` | Global / Recurso |
| **Modelo de Agendamento** | `modagt` | `/configuracao/modelo-agendamento` | `/api/v1/ModeloAgendamento` | `ModeloAgendamento` | Estabelecimento / Tipo de Operação |
| **Modelo de Card (Cartões Kanban)** | `cartoeskanban` | `/configuracao/cartoes-kanban` | `/api/v1/ConfiguracaoCardWorkflow` | `ConfiguracaoCardWorkflow` | Estabelecimento / Fluxo |
| **Funcionalidades por Estabelecimento** | `funcestab` | `/configuracao/funcionalidades-estabelecimento` | `/api/v1/FuncionalidadesEstabelecimento` | `FuncionalidadeEstabelecimento` | Estabelecimento + Recurso + Operação + Fluxo + Material |
| **Central de Integrações** | `centralintegracoes` | `/configuracao/central-integracoes` | `/api/v1/CentralIntegracoes` | `CentralIntegracoes` | Estabelecimento / Integração |

## Arquitetura de ponta a ponta

```mermaid
flowchart LR
  Menu["Menu: Configuração → Modularização"] --> UI["6 Features Angular em features/configuracao/*"]
  UI --> Guard["DefaultGuard (Claim do subitem)"]
  Guard --> API["Minimal APIs (/api/v1/*)"]
  API --> Med["SmartZ.Mediator (Commands/Queries)"]
  Med --> DB[("SmartZDbContext (SQL Server)")]
  DB --> Cons1["81 consumidores em SmartZ.Application"]
  DB --> Cons2["Telas WEB (AppInitializer, Kanban, Agendamento)"]
  DB --> Cons3["Workers de Integração e Escalation"]
```

## Detalhamento e matriz de impacto

### 1. Imagens do Sistema

- **WEB:** `WEB/src/app/features/configuracao/imagens-sistema/` (consumido no boot via `ImagensSistemaService.getImages()` em `app.config.ts`).
- **API:** `API/SmartZ.API/Endpoints/Sistema/ImagensSistemaEndpoints.cs`.
- **Impacto:** substitui logotipos do shell, login, relatórios e tickets impressos.

### 2. Campos Complementares

- **WEB:** `WEB/src/app/features/configuracao/campo-complementar/` (`listar` e `editar`).
- **API:** `API/SmartZ.API/Endpoints/Sistema/CamposComplementaresEndpoints.cs`.
- **Impacto:** injeta atributos dinâmicos em agendamentos, ordens de pesagem e cadastros operacionais.

### 3. Modelo de Agendamento

- **WEB:** `WEB/src/app/features/configuracao/modelo-agendamento/`.
- **API:** `API/SmartZ.API/Endpoints/Configuracao/ModeloAgendamentoEndpoints.cs`.
- **Impacto:** controla obrigatoriedade e visibilidade de campos nos fluxos de agendamento rodoviário e autoatendimento.

### 4. Modelo de Card (Cartões Kanban)

- **WEB:** `WEB/src/app/features/configuracao/cartoes-kanban/`.
- **API:** `API/SmartZ.API/Endpoints/Logistica/ConfiguracaoCardWorkflowEndpoints.cs`.
- **Impacto:** define quais informações aparecem nos cards do Kanban de pátio e como o operador visualiza gargalos.

### 5. Funcionalidades por Estabelecimento

- **WEB:** `WEB/src/app/features/configuracao/funcionalidades-estabelecimento/`.
- **API:** `API/SmartZ.API/Endpoints/Configuracao/FuncionalidadesEstabelecimentoEndpoints.cs` (`GET /{estabelecimentoId}`, `PUT /{estabelecimentoId}`, `PUT /{estabelecimentoId}/lote`).
- **Impacto:** núcleo de feature flags hierárquicas (estabelecimento → recurso → tipo de operação → tipo de fluxo → material) que habilita/desabilita validações críticas em pesagem, tolerância, PIMS, autoatendimento e OCR. Consulte a tabela detalhada de cada flag em [Funcionalidades por Estabelecimento](/docs/arquitetura-funcionalidades-estabelecimento).

### 6. Central de Integrações

- **WEB:** `WEB/src/app/features/configuracao/central-integracoes/`.
- **API:** `API/SmartZ.API/Endpoints/Configuracao/CentralIntegracoesEndpoints.cs`.
- **Impacto:** controla habilitação e parâmetros de integrações externas por estabelecimento, impactando workers de Outbox e clientes HTTP.

## Relação com a Central de Escalation

- **Funcionalidades por Estabelecimento** controla validações de divergência de peso, tolerâncias e bloqueios operacionais que disparam eventos elegíveis para **Escalation**.
- **Central de Integrações** governa integrações e canais externos utilizados no ecossistema de Mensageria/Escalation.
- **Modelo de Card (Kanban)** expõe visualmente no pátio os veículos/ordens retidos aguardando aprovação.

## Riscos e atenção operacional

- **Concorrência otimista:** `FuncionalidadesEstabelecimentoEndpoints` trata explicitamente `DbUpdateConcurrencyException` retornando `409 Conflict` (`Error_WorkflowCard_Conflict`) para evitar sobrescrita silenciosa entre dois administradores.
- **Acesso escopado:** todas as operações validam se `usuarioAPI.Id` possui acesso ao `estabelecimentoId` solicitado, retornando `403 Forbidden` em caso de violação.
