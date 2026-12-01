---
id: arquitetura-central-escalation
title: Central de Escalation (Arquitetura, Estados e Regras)
section: arquitetura
order: 9
summary: Documentação técnica completa da Central de Escalation do ZELLA — shell unificado mensageria-central, workflow multinível de aprovação, máquina de estados, ADR-2026-10, eventos Outbox e matriz de permissões.
tags:
  - escalation
  - workflow
  - mensageria
  - aprovacao
  - outbox
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts
    symbol: MENSAGERIA_CENTRAL_ROUTES
    note: Rotas unificadas da Central de Escalation (modelos, canais, mensagens, eventos, cadastros-escalation, workflow)
  - path: API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs
    symbol: EscalationWorkflowEndpoints
    note: Minimal APIs de regras, configurações operacionais, instâncias, decisões e cancelamento
  - path: API/SmartZ.Domain/Models/Escalation/InstanciaEscalation.cs
    symbol: InstanciaEscalation
    note: Agregado de domínio com máquina de estados, invariantes e emissão de eventos de integração
  - path: docs/architecture/decisions/adr-2026-10-vinculo-escalation-workflow.md
    symbol: ADR-2026-10
    note: Decisão de vínculo entre RegraEscalation e o cadastro operacional legado sem FK restritiva
  - path: API/SmartZ.API/Background/Notificacoes/NotificacaoEscalationEmailWorker.cs
    symbol: NotificacaoEscalationEmailWorker
    note: Worker de envio de notificações de e-mail de Escalation
related:
  - arquitetura-modularizacao-sistema
  - backend-transacoes-unit-of-work
  - integracoes-catalogo-externo
---

## Visão geral e propósito de negócio

A **Central de Escalation** unifica no ZELLA a governança de **aprovações multinível** (Workflow de Aprovação) com o **cadastro operacional de Escalation** e os recursos de **Mensageria** (modelos de mensagem, canais SMTP/WhatsApp/InApp, eventos de sistema e histórico de disparos). Ela é acessada no menu em **Configuração → Mensageria → Central de Escalation** (`/configuracao/integracao/mensageria/modelo-mensagem/central`).

As rotas legadas em `/configuracao/escalation` (`listar`, `novo`, `editar/:id`) não mantêm mais uma tela isolada: todas redirecionam automaticamente para `/central/cadastros-escalation`.

> [!TIP]
> Consulte a visão interativa de componentes, estados, invariantes e matriz de permissões em `/modulos/central-escalation`.

## Arquitetura dos componentes

| Camada | Componente | Caminho real no ZELLA | Papel |
| --- | --- | --- | --- |
| WEB | `MensageriaCentralComponent` | `WEB/src/app/features/configuracao/mensageria-central/mensageria-central.component.ts` | Shell da Central com abas Início, Modelos, Canais, Mensagens, Eventos, Cadastros e Workflow. |
| WEB | `WorkflowAprovacaoComponent` | `WEB/src/app/features/configuracao/mensageria-central/workflow/workflow-aprovacao.component.ts` | Gestão de regras multinível, acompanhamento de instâncias, decisão e cancelamento. |
| API | `EscalationWorkflowEndpoints` | `API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs` | Minimal APIs `/api/v1/EscalationWorkflow/estabelecimentos/{id}/...`. |
| API | `EscalationsEndpoints` | `API/SmartZ.API/Endpoints/Balanca/EscalationsEndpoints.cs` | Minimal APIs CRUD `/api/v1/Escalation` para cadastros operacionais legados. |
| Domain | `InstanciaEscalation` / `RegraEscalation` | `API/SmartZ.Domain/Models/Escalation/InstanciaEscalation.cs` | Máquina de estados, regras de segregação, snapshot de níveis e emissão de eventos. |
| Workers | `OutboxMensageriaWorker` & `DisparoMensageriaWorker` | `API/SmartZ.API/Background/Mensageria/OutboxMensageriaWorker.cs` | Processam eventos de integração persistidos no Outbox e entregam via Email, WhatsApp (Blip) ou InApp. |
| Workers | `NotificacaoEscalationEmailWorker` | `API/SmartZ.API/Background/Notificacoes/NotificacaoEscalationEmailWorker.cs` | Polling a cada 1 minuto para envio de e-mails pendentes do fluxo operacional de Escalation. |

## Máquina de estados de `InstanciaEscalation`

Os estados são definidos em `SmartZ.Domain.Models.Aprovacao.EscalationStatus` (`Pendente = 1`, `Aprovada = 2`, `Reprovada = 3`, `Cancelada = 4`).

```mermaid
stateDiagram-v2
  [*] --> Pendente: IniciarEscalationCommand (NivelAtual = 1)
  Pendente --> Pendente: Decidir(aprovar=true) e NivelAtual < TotalNiveis
  Pendente --> Aprovada: Decidir(aprovar=true) no último nível
  Pendente --> Reprovada: Decidir(aprovar=false) em qualquer nível
  Pendente --> Cancelada: Cancelar(solicitanteId) pelo solicitante original
  Aprovada --> [*]
  Reprovada --> [*]
  Cancelada --> [*]
```

## Regras de negócio e invariantes verificadas no código

1. **Segregação de função:** o solicitante **nunca pode aprovar a própria instância** (`usuarioId == SolicitanteId` lança `EscalationDomainException`).
2. **Aprovação por nível e perfil:** somente um usuário cujo `PerfilAcessoId` corresponda ao `NivelAtual` e que possua autorização no `EstabelecimentoId` pode decidir.
3. **Cancelamento exclusivo:** apenas o `SolicitanteId` original pode cancelar uma instância, e somente enquanto `Status == Pendente` (os níveis pendentes passam para `DecisaoNivelEscalation.Ignorada`).
4. **Idempotência obrigatória:** toda instância exige `ChaveIdempotencia` (máx. 200 caracteres), prevenindo duplicação de solicitações em retries.
5. **Conclusão idempotente da ação de negócio:** `TentarRegistrarAcaoNegocioConcluida()` exige `Status == Aprovada` e marca `AcaoNegocioConcluidaEmUtc` uma única vez (retorna `false` em chamadas repetidas).
6. **Vínculo com o cadastro operacional (`ADR-2026-10`):** `RegraEscalation` armazena a tupla `(EscalationOperacionalId, EventoSistemaOperacionalId, MaterialId)` **sem Foreign Key SQL** para as tabelas legadas (que sofrem remoção física em edições), validando consistência em runtime na camada Application.

## Eventos de integração e entrega assíncrona

Ao transitar de estado, `InstanciaEscalation` gera eventos de contrato `IEventoIntegracao` versionados que alimentam o **Outbox de Mensageria**:

- `smartz.escalation.pendente.v1` (`EventoEscalationPendente`) — emitido na criação e a cada avanço de nível para notificar o perfil aprovador da etapa seguinte.
- `smartz.escalation.decisao.v1` (`EventoEscalationDecidido`) — emitido em toda decisão (aprovação intermediária, aprovação final ou reprovação).
- `smartz.escalation.encerrado.v1` (`EventoEscalationEncerrado`) — emitido ao encerrar por reprovação ou cancelamento para notificar o solicitante.

## Matriz de permissões (WEB × API)

| Área / Operação | Claim | Ação |
| --- | --- | --- |
| Central → Workflow (tela e consultas GET) | `Escalation` | `Consultar` |
| Criar regra ou iniciar instância (POST) | `Escalation` | `Adicionar` |
| Decidir (aprovar/reprovar) ou cancelar instância (POST) | `Escalation` | `Atualizar` |
| Cadastros de Escalation (CRUD legado) | `Escalation` | `Consultar`, `Adicionar`, `Atualizar`, `Excluir` |
| Modelos de Mensagem | `TemplateMensagem` | `Consultar`, `Adicionar`, `Atualizar` |
| Canais e Mensagens/Disparos | `MensageriaNotificacoes` | `Consultar` |
| Eventos do Sistema | `EventoSistema` | `Consultar`, `Adicionar`, `Atualizar` |

## Observabilidade e diagnóstico

- Todas as instâncias carregam `CorrelationId`, `Revisao` (controle de versão) e timestamps UTC (`CriadaEmUtc`, `AtualizadaEmUtc`, `ConcluidaEmUtc`, `AcaoNegocioConcluidaEmUtc`).
- O backlog de entregas e falhas é monitorado por `MensageriaBacklogMetricsWorker`, `MensageriaWorkerHealthState` e `MensageriaReadinessHealthCheck` (exposto no `/health`).
