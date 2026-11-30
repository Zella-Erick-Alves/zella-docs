---
id: engenharia-governanca-sdd-agents
title: Governança, .agents, ADRs e SDD
section: engenharia
order: 1
summary: Hierarquia normativa do ZELLA (.agents v2.1.0), 5 skills, processo SDD (níveis 1-3, estados independentes, IDs), inventário de 110 specs e conflitos documentais abertos.
tags:
  - governanca
  - agents
  - sdd
  - adrs
  - skills
status: verified
audience: internal
sources:
  - path: .agents/README.md
    note: Hierarquia de precedência e resolução de conflitos
  - path: .agents/VERSION.md
    note: Versão atual 2.1.0 (baseline 2026-11-09, i18n em 2026-11-30)
  - path: .agents/rules/workspace-rules.md
    note: Regras normativas de CQRS, i18n, Angular, DDD, segurança e clean code
  - path: docs/sdd/README.md
    note: Processo SDD por nível de risco, estados independentes e IDs canônicos
  - path: docs/specifications/features/README.md
    note: Catálogo de 107 pastas catalogadas (110 no disco) e 10 specs avulsas
related:
  - backend-application-cqrs
  - engenharia-manutencao-portal
---

## Hierarquia Normativa (`.agents/README.md`)

Em caso de dúvida ou divergência documental no ZELLA, prevalece a ordem:

1. Pedido atual do usuário (escopo e decisões aprovadas).
2. `AGENTS.md` (ponto de entrada operacional e preservação do checkout).
3. `.agents/rules/workspace-rules.md` (regras normativas — versão atual **2.1.0** em `.agents/VERSION.md`).
4. `docs/sdd/README.md` + especificação individual da feature.
5. ADRs aprovados em `docs/architecture/decisions/` + guias subordinados em `docs/architecture/`.
6. Skills em `.agents/skills/` (procedimentos; **não** substituem regras normativas).
7. Auditorias e relatórios históricos (apenas snapshots temporais).

### 5 Skills Especializadas (`.agents/skills/`)

| Skill | Responsabilidade |
|---|---|
| `spec-driven-change` | Conduz mudanças pelo fluxo SDD proporcional ao risco (níveis 1–3) |
| `validar-arquitetura` | Audita fronteiras `.csproj`, `EndpointBase`, ADRs e testes arquiteturais |
| `validar-backend-cqrs` | Audita `SmartZ.Mediator`, `CancellationToken`, FluentValidation, pipeline e localização API |
| `validar-frontend-angular` | Audita Angular 21 zoneless, ausência de tipos locais em comp/services, Transloco e Vitest |
| `validar-acessibilidade-a11y` | Audita semântica HTML, atributos traduzidos (`aria-label`, `title`, `alt`), teclado e ESLint a11y |

## Processo SDD (`docs/sdd/README.md` e `WEB/tools/sdd-validator/`)

- **Níveis de Risco:** Nível 1 (correção pequena localizada; spec opcional), Nível 2 (feature/comportamento observável; exige spec, plano, tasks, validação), Nível 3 (arquitetura/segurança/migrations/contratos; exige ADR e análise de rollback).
- **Dimensões independentes de estado:** estado documental (`Draft`..`Archived`), estado de implementação (`proposta`..`implementada`), validação técnica (`não iniciada`..`validada`), homologação (`não requerida`..`aprovada`) e testes (`planejado`..`aprovado`).
- **IDs Canônicos:** `SPEC-<AREA>-<slug>`, `RF-NN`, `RNF-NN`, `AC-<slug>`, `T-NN`, `TEST-<slug>`, `EVID-<checkpoint>-<AAAAMMDD>-<slug>`.
- **Templates oficiais (`docs/sdd/templates/`):** `feature-spec.md`, `implementation-plan.md`, `task-breakdown.md` e `validation-report.md`.
- **Inventário de Especificações (`docs/specifications/features/`):** **110 diretórios** e **54 arquivos `.md`** na raiz (107 diretórios e 10 specs avulsas constam no catálogo `features/README.md`).

## Divergências Documentais Abertas (Não Resolvidas Silenciosamente)

| Divergência | Evidência |
|---|---|
| `ADR-PROP-ARQ-CQRS-CONTRACTS` ainda **Proposto (não aprovado)** vs. adoção parcial de `Contracts/V1` e `Contracts/V2` em `workspace-rules.md` (v2.0.0) | `docs/architecture/proposals/ADR-PROP-ARQ-CQRS-CONTRACTS.md` vs. `.agents/CHANGELOG.md` |
| Drift de versão em `.agents/README.md` (linha 5 cita `1.0.0` vs. `VERSION.md` `2.1.0`) | `.agents/README.md`, `.agents/VERSION.md` |
| 2 ADRs aceitos (`adr-2026-10-remove-zeca-chat-proxy.md` e `adr-2026-10-zeca-access-tickets.md`) ausentes no índice `decisions/README.md` | `docs/architecture/decisions/` |
| `kanban-card-config-estabelecimento.md` informa implementação autorizada no corpo, mas `proposals/README.md` lista como proposta não aprovada | `docs/architecture/proposals/` |
| `backend-strategy.md` exemplifica `MediatR` e `IUnitOfWork` (obsoletos frente às regras vigentes) | `docs/architecture/proposals/backend-strategy.md` |
| Drift no catálogo `features/README.md`: 3 diretórios (`SPEC-CADASTRO-importacao-assincrona-equipamentos`, `SPEC-CADASTRO-importacao-assincrona-usuarios`, `SPEC-IA-deploy-iframe`) e specs avulsas fora do índice; 4 pastas sem spec canônica/SPEC ID | `docs/specifications/features/README.md` |

Explore o status detalhado de cada decisão no [Catálogo de ADRs e Propostas](/engenharia/decisoes).
