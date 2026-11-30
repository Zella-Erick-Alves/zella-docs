---
id: inicio-apresentacao
title: Apresentação do ZELLA Docs
section: inicio
order: 1
summary: Propósito do portal independente ZELLA Docs, metodologia baseada em evidências de código e mapa de navegação.
tags:
  - visao-geral
  - onboarding
  - portal
status: verified
audience: internal
sources:
  - path: AGENTS.md
    note: Ponto de entrada de governança do repositório ZELLA
  - path: docs/README.md
    note: Política central de organização documental do ZELLA
  - path: API/SmartZ.sln
    note: Solution .NET 10 com 15 projetos
  - path: WEB/package.json
    note: Aplicação frontend Angular 21 (smartz-web)
related:
  - inicio-comecando
  - arquitetura-visao-geral
---

## Objetivo do Portal

O **ZELLA Docs** é uma aplicação Angular independente, versionada em diretório irmão (`ZELLA-DOCS`), criada para centralizar e tornar navegável a arquitetura técnica real do sistema **ZELLA** (gestão logística, pátio, balança, agendamentos, processos industriais, integrações SAP/Rumo/Conecta e assistência ZECA).

Toda informação técnica publicada neste portal segue três princípios:

1. **Evidência verificável no código:** afirmações arquiteturais referenciam arquivos, símbolos, projetos e o commit Git analisado (`8bb9533a6dc`).
2. **Separação entre implementado e proposto:** decisões aprovadas (como `ADR-ARQ-2026-11-UOW-01`) são distinguidas de propostas ainda não aprovadas (como `ADR-PROP-ARQ-CQRS-CONTRACTS`) e de componentes presentes no repositório mas inativos em runtime.
3. **Isolamento total do ZELLA:** o portal funciona de forma estática no navegador, sem depender do backend ZELLA em tempo de execução e sem modificar o repositório original.

## Como Encontrar uma Funcionalidade

Se você é um desenvolvedor novo no ZELLA e precisa localizar onde uma regra ou tela está implementada:

1. Abra [Explorar Módulos](/explorar/modulos) para visualizar o corte vertical completo (`WEB` → `API` → `Application` → `Domain` → `Data` → `Workers`).
2. Use a busca global (`Ctrl + K`) para pesquisar por módulo, rota HTTP, handler, ADR ou tecnologia.
3. Consulte o [Catálogo de Endpoints](/explorar/endpoints) para mapear rotas `/api/v1/*` e `/api/v2/*` até os arquivos em `API/SmartZ.API/Endpoints/`.
4. Verifique o [Catálogo de ADRs](/engenharia/decisoes) antes de alterar contratos HTTP, transações ou fronteiras de camada.

## Mapa das Seções

| Seção | Conteúdo Principal |
|---|---|
| **Arquitetura** | Visão geral C4, containers, grafo de 15 projetos `.csproj`, exceção `Application -> Data` e galeria de diagramas |
| **Frontend** | Angular 21 zoneless, interceptors, Transloco 4 idiomas, SignalR, PrimeNG 21 e as 11 features de `WEB/` |
| **Backend** | `SmartZ.API` (pipeline de 21 etapas), `SmartZ.Application` / `SmartZ.Mediator`, `SmartZ.Domain` e `SmartZ.Data` |
| **Integrações** | SAP/Node-RED, Rumo, Conecta, SEFAZ, ZECA/OCR, Mensageria/Blip, Outbox e 15+3 workers |
| **Observabilidade & Segurança** | Serilog, OpenTelemetry, `X-Correlation-ID`, Health Checks, JWT cookie `HttpOnly` e RBAC por claims |
| **DevOps & Qualidade** | Pipelines IIS (`CI-ZELLA-GERAL`), ausência de CI geral, `Test-SmartZ.ps1`, Vitest, Cypress e Stryker |
| **Engenharia** | Governança `.agents` (v2.1.0), SDD, 12 ADRs + 4 propostas e estratégia de sincronização futura |
