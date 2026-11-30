---
id: frontend-catalogo-reuso-shared
title: Catálogo de Reuso do WEB (Componentes, Pipes, Validators e Utils)
section: frontend
order: 7
summary: Guia de reuso de todos os artefatos compartilhados em WEB/src/app/shared (40 componentes, 16 services, 9 pipes, 2 diretivas, 12 validators e utilitários) para evitar duplicação.
tags:
  - shared
  - componentes
  - pipes
  - validators
  - utils
  - reuso
status: verified
audience: internal
sources:
  - path: WEB/src/app/shared/components/
    note: 40 pastas de componentes compartilhados (36 com stories Storybook e testes Cypress)
  - path: WEB/src/app/shared/services/
    note: 16 services transversais (Session, ClaimHelper, Notification, SignalR, ExportacaoDados, etc.)
  - path: WEB/src/app/shared/utils/
    note: Utilitários (ApiErrorUtils, FormUtils, DocumentoAcessoUtils, FileValidation, validators e resolvers)
  - path: WEB/src/app/shared/pipes/
    note: 9 pipes utilitários (cep, cnpj, cpf, date, date24h, placa, safe, tabela)
related:
  - frontend-arquitetura-angular
  - arquitetura-classes-base-toasts-endpoints
  - frontend-i18n-acessibilidade
---

Antes de criar um novo componente, pipe, validador ou helper no `ZELLA/WEB`, consulte este catálogo para reutilizar o que já existe em `WEB/src/app/shared/`.

## 1. Componentes Compartilhados (`WEB/src/app/shared/components/` — 40 componentes)

| Grupo | Componentes Disponíveis | Finalidade |
|---|---|---|
| **CRUD & Headers** | `header-listagem`, `header-edicao`, `crud-header`, `crud-footer`, `custom-toolbar`, `botao-ativo`, `botao-fullscreen`, `botao-inforegistro`, `botao-menu-acoes` | Padronizam listagens, formulários e botões já integrados ao `ClaimHelperService` (`recursoClaim`, `exibirNovo`, `habilitarConfirmar`, `habilitarDeletar`). |
| **Formulários & Campos** | `campo-dinamico`, `campo-obrigatorio`, `dropdown-lazy`, `form-conjunto`, `conjunto`, `material`, `smz-entidade`, `smz-quantidade`, `smz-range-date` | Campos reutilizáveis com lazy loading, seletores de entidade/material/quantidade e intervalos de data. |
| **Gráficos (6)** | `grafico-area`, `grafico-barras-horizontal`, `grafico-barras-ou-linhas`, `grafico-duplo`, `grafico-pizza`, `grafico-rosquinha` | Encapsulam gráficos padronizados para dashboards e relatórios. |
| **Modais & Operação** | `modal-cancelamento-agendamento`, `modal-contratos`, `modal-esqueci-minha-senha`, `modal-importacao`, `ocorrencia`, `card-fluxo`, `detalhes-doca`, `appointment-invite` | Fluxos transversais reutilizados em múltiplas features. |
| **Feedback & Estados** | `notification`, `badge`, `balao-informacao`, `custom-progress-bar`, `message-panel-erro`, `message-panel-semdados`, `smz-empty-data`, `timer-diferenca-tempo` | Mensagens vazias, erros, badges, tooltips e contadores de tempo. |

## 2. Pipes e Diretivas (`shared/pipes/` e `shared/directives/`)

- **Pipes (9):** `cep.pipe.ts`, `cnpj.pipe.ts`, `cpf.pipe.ts`, `date.pipe.ts`, `date24h.pipe.ts`, `placa.pipe.ts`, `safe.pipe.ts`, `tabela.pipe.ts` (+ `pipe.service.ts`).
- **Diretivas (2):** `date-mask.directive.ts` (`[dateMask]`) e `timeline-tooltip.directive.ts` (`[appTimelineTooltip]`). *(Não existem diretivas customizadas de autorização no WEB.)*

## 3. Validators e Utilitários (`shared/utils/`)

- **Validators de formulário (12):** `cnh.validator.ts`, `cnpj.validator.ts`, `cpf.validator.ts`, `documento.validator.ts`, `idade.validator.ts`, `senha.validator.ts`, `sequencia-elemento.validator.ts`, `date.validator.utils.ts`, `limit-date.valildator.ts`, `max-dias.valildator.ts`, `min-dias.valildator.ts`, `past-or-today.validator.ts`.
- **Utilitários principais (7):**
  - `ApiErrorUtils` (`api-error.utils.ts`): normaliza Problem Details RFC 9457, extrai `correlationId`/`traceId` e mensagens de erro.
  - `FormUtils` (`form.utils.ts`) e `GenericValidator` (`generic.form.validator.ts`): binding de erros de formulário e validação reativa.
  - `DocumentoAcessoUtils` (`documento-acesso.utils.ts`): `usuarioPodeBaixarTipoDocumento(...)` verificando `permiteVisualizarDocumentos` + `documentoanexo.tipo.<id>`.
  - `FileValidation` (`file.validation.ts`), `ArrayUtils` (`array.utils.ts`), `imagem-base64.ts` e `AppLocalStorage`.
- **Services compartilhados (16):** `BaseService`, `GenericService`, `SessionService`, `SessionLogoutService`, `StorageHelperService`, `ClaimHelperService`, `NotificationService`, `SignalrService`, `ThemeService`, `ExportacaoDadosService`, `DocumentOcrService`, `ZecaAccessTicketService`, `NotificacaoEscalationService`, `MobileExperienceService`, `AudioService` e `UtilsService`.
