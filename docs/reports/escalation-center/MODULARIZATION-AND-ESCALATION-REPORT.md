# Relatório Técnico — Modularização e Central de Escalation

- **Data da análise:** 01/12/2026
- **Commit ZELLA analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2` (branch `stg`)

## 1. Submenu Modularização (`Configuração → Modularização`)

Identificado em `WEB/src/app/shared/layout/app.menu.service.ts` (linhas 815–855) com **6 subitens reais**:

1. **Imagens do Sistema** (`imgsys`) — `/configuracao/imagens-sistema` → `/api/v1/ImagensSistema`
2. **Campos Complementares** (`campcomp`) — `/configuracao/campo-complementar` → `/api/v1/CamposComplementares`
3. **Modelo de Agendamento** (`modagt`) — `/configuracao/modelo-agendamento` → `/api/v1/ModeloAgendamento`
4. **Modelo de Card (Cartões Kanban)** (`cartoeskanban`) — `/configuracao/cartoes-kanban` → `/api/v1/ConfiguracaoCardWorkflow`
5. **Funcionalidades por Estabelecimento** (`funcestab`) — `/configuracao/funcionalidades-estabelecimento` → `/api/v1/FuncionalidadesEstabelecimento`
6. **Central de Integrações** (`centralintegracoes`) — `/configuracao/central-integracoes` → `/api/v1/CentralIntegracoes`

- **Evidências extraídas:** 23 rotas API mapeadas e **81 consumidores** na camada `SmartZ.Application`.
- **Artefatos:** `docs/content/arquitetura-modularizacao-sistema.md`, `docs/generated/modularization/*.json`, rota `/modulos/modularizacao`.

## 2. Central de Escalation

- **Shell unificado:** `WEB/src/app/features/configuracao/mensageria-central/` (rotas legadas `/configuracao/escalation` redirecionam para `/central/cadastros-escalation`).
- **Domínio:** `InstanciaEscalation` com 4 estados (`Pendente`, `Aprovada`, `Reprovada`, `Cancelada`), segregação de função (`usuarioId != SolicitanteId`), idempotência (`ChaveIdempotencia`), e 3 eventos de integração (`smartz.escalation.{pendente,decisao,encerrado}.v1`).
- **Decisão vinculada:** `ADR-2026-10` — tupla `(EscalationOperacionalId, EventoSistemaOperacionalId, MaterialId)` sem FK SQL restritiva para o legado.
- **Workers:** `NotificacaoEscalationEmailWorker` (polling 1 min) + `OutboxMensageriaWorker` + `DisparoMensageriaWorker`.
- **Artefatos:** `docs/content/arquitetura-central-escalation.md`, `docs/generated/escalation-center/*.json`, rota `/modulos/central-escalation`.
