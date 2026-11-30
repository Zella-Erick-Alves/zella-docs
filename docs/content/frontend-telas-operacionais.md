---
id: frontend-telas-operacionais
title: Como Funcionam as Principais Telas Operacionais do WEB
section: frontend
order: 5
summary: Funcionamento real das telas-chave do ZELLA WEB (Agendamento, Grade de Operação, Timeline, Kanban, Digital Twin, Cockpit, Balança Rodoviária/Ferroviária e Central de Importações).
tags:
  - telas-operacionais
  - agendamento
  - kanban
  - digital-twin
  - balanca
  - importacoes
  - signalr
status: verified
audience: internal
sources:
  - path: WEB/src/app/features/logistica/planejamento/agendamento/agendamento.routes.ts
    note: Rotas e fluxo do módulo de Agendamento
  - path: WEB/src/app/features/gestao/kanban/kanban.component.ts
    symbol: KanbanComponent
    note: Board operacional com SignalR /hub/notificacao (AtualizarFluxo) e Faturamento SAP V2
  - path: WEB/src/app/features/gestao/digital-twin/digital-twin.component.ts
    symbol: DigitalTwinComponent
    note: Mapa Leaflet/Geoman com hubs /hubs/digital-twin e /hub/notificacao
  - path: WEB/src/app/features/balanca/ordem-pesagem-ferroviaria/
    note: Pesagem ferroviária com integração Tulha e Tolflux
  - path: WEB/src/app/features/logistica/cliente/importacoes/listar/listar.component.ts
    symbol: ListarImportacoesComponent
    note: Central de Importações com 8 planilhas, Hangfire e SignalR /hubs/central-importacoes
related:
  - frontend-features-catalogo
  - arquitetura-configuracoes-ambientes
  - arquitetura-web-e-api-integrados
---

## 1. Agendamento, Janelas, Grade de Operação e Timeline

### Agendamento (`features/logistica/planejamento/agendamento/`)

- **Telas e subcomponentes:** listagem (`listar`), formulário (`editar`), busca de janela (`busca-janela`), anexo fiscal (`anexar-doc-fiscal`), comprovante (`comprovante-agendamento`) e relatórios.
- **Endpoints principais:** CRUD em `/api/v1/agendamento`, `ConfiguracaoEdicao`, `VerificaBloqueioAtualizacao/{id}`, `ConfirmarAgendamento/{id}`, `ConfirmarAgendamentosEmMassa`, `LiberarAgendamento/{id}`, `checkin/{id}`, `AnexarDocumento` e cancelamento via `PUT /api/v1/ProcessoOperacao/Cancelar`.
- **Dinâmica:** os campos exibidos e obrigatórios no formulário são controlados dinamicamente por `ModeloAgendamento` (`/api/v1/ModeloAgendamento`) e pelos campos complementares.

### Grade de Operação (`features/logistica/planejamento/grade-operacao/`)

- **Visualização:** Gantt interativo **Horizontal** e **Vertical** exibindo faixas/vagas por local e horário (`POST /api/v1/Janela/ObterGradeOperacao`).
- **Ações por vaga:** criar/editar agendamento, selecionar cotas/contratos/autorizações, realizar check-in (com redirecionamento opcional para associação de tag), imprimir comprovante, cancelar ou realocar vaga (`POST /api/v1/Janela/TrocarVaga`).

### Timeline (`features/logistica/planejamento/timeline/`)

- Exibe a progressão etapa a etapa de um `ProcessoOperacao` (`GET /api/v1/ProcessoOperacao/{id}`), tempo decorrido por etapa, histórico de chamadas de fila (`GET /api/v1/GestaoFila/Historico/Chamadas/{id}`) e apontamento de ocorrências (`POST /api/v1/ApontamentoProcesso/ListaApontamentos`).

## 2. Kanban, Cockpit e Digital Twin (`features/gestao/`)

### Kanban (`features/gestao/kanban/`)

- **Visões:** `PorEtapa` ou `PorLocal` (`GET /api/v1/Kanban/ObterCabecalhoKanban/...` e `POST /api/v1/Kanban/ObterItensKanban`).
- **Tempo real (SignalR):** conecta em `${UrlAPI}/hub/notificacao`, entra no grupo `'Atualizacao'` e escuta o evento `'AtualizarFluxo'` filtrado pelo `fluxoId` ativo.
- **Operações no card:** movimentação de etapa (`POST /api/v1/Evento`), chamada manual de fila (`POST /api/v1/GestaoFila/ChamadaManual`), conformidade documental/anexos, reenvio de checklist, cancelamento de operação/ordem de pesagem e gestão de **Faturamento SAP V2** (`/api/v2/integracao/sap/faturamento/solicitacoes/*`).

### Digital Twin (`features/gestao/digital-twin/`)

- **Mapa interativo:** utiliza **Leaflet + `@geoman-io/leaflet-geoman-free`** sobre imagem de satélite Esri World Imagery (suporta modo standalone e `monitorEmbed`).
- **Tempo real (2 hubs SignalR):**
  1. `DigitalTwinSignalrService` → `/hubs/digital-twin` (`JoinEstabelecimentoGroup`, evento `'ReceiveTruckUpdate'`).
  2. `DashboardOperacaoSignalrService` → `/hub/notificacao` (grupo `'AtualizacaoDashboardOperacao'`, evento `'DashboardOperacaoAtualizado'` com debounce de 250ms).
- **Fluxo:** permite desenhar/salvar polígonos geofenced de estabelecimentos e locais operacionais (`/api/v1/digital-twin/*`), exibindo ocupação em tempo real.

### Cockpit (`features/gestao/cockpit/`)

- Consolida indicadores (`POST /api/v1/Cockpit/Indicadores`), navegador de processos (`POST /api/v1/Cockpit/Processos`), sparkline G2G (ApexCharts), metas configuráveis por estabelecimento (`POST /api/v1/Cockpit/Metricas/{estabelecimentoId}`), atualização via SignalR (`DashboardOperacaoAtualizado`) + fallback `setInterval` de 60s e exportação XLSX.

## 3. Balança Rodoviária e Ferroviária (`features/balanca/`)

| Submódulo | Fluxo Operacional | Endpoints Específicos |
|---|---|---|
| **`ordem-pesagem`** | Gestão de ordens rodoviárias, captura/cancelamento/recusa de `RegistroPeso`, aceite manual de tolerância (`aceitar`), associação de tag tanque/levedura, impressão de etiquetas e comandos para balanças autônomas | `/api/v1/OrdemPesagem/*`, `/api/v1/RegistroPeso/*`, `/api/v1/ControlaAutonomo/EnviarComandoAutonomo` |
| **`abrir-ordem-pesagem`** | Abertura avulsa em 2 etapas (`etapaAtual: 1 \| 2`) com sugestão de recebimento de transbordo e **parser XML de NF-e** (`nfe-transbordo-xml.parser.ts`) | `/api/v1/OrdemPesagem/AbrirOrdemPesagem`, `/api/v1/OrdemPesagem/Transbordo/Recebimento` |
| **`ordem-pesagem-ferroviaria`** | Pesagem de vagões vinculada a ordens de recebimento, desbloqueio/captura de peso de **Tulha**, programação e comandos de automação **Tolflux** e cálculo de volume de etanol em vagão | `/api/v1/OrdemPesagemFerroviaria/{id}/desbloquear`, `.../peso`, `.../tolflux/programar`, `.../tolflux/acao` |

## 4. Central de Importações (`features/logistica/cliente/importacoes/`)

- **Localização real:** reside em `features/logistica/cliente/importacoes/` (acessada pela rota `/configuracao/importacoes/central` com `ImportacoesAcessoGuard`).
- **8 processadores de planilhas (`.xlsx`/`.xls` até 10 MB):** `Cliente`, `Transportador`, `Motorista`, `Fornecedor`, `Material`, `Equipamento`, `Usuario` e `CategoriaEquipamento`.
- **Tempo real + resiliência:** `CentralImportacoesSignalrService` conecta em `/hubs/central-importacoes` escutando `'ImportacaoAtualizada'` (debounce 250ms), com **fallback automático para polling a cada 30s** quando desconectado e refresh no evento `visibilitychange`.
