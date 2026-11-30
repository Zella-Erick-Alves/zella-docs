---
id: arquitetura-configuracoes-ambientes
title: Configurações, Feature Toggles e Ambientes
section: arquitetura
order: 4
summary: Mapa completo de WEB/src/environments, telas de configuração (Parâmetros, Funcionalidades por Estabelecimento, Central de Integrações, Modelo Agendamento, IoT, Mensageria) e subsistemas API/Configuration.
tags:
  - configuracoes
  - feature-toggles
  - environments
  - iot
  - mensageria
status: verified
audience: internal
sources:
  - path: WEB/src/environments/environment.common.ts
    note: Base comum herdada pelos ambientes dev, debug, stg e prod
  - path: WEB/src/app/features/configuracao/funcionalidades-estabelecimento/funcionalidades-estabelecimento.component.ts
    note: Feature toggles operacionais por estabelecimento, recurso, operação, fluxo e material
  - path: WEB/src/app/features/configuracao/central-integracoes/central-integracoes.component.ts
    note: Painel de ativação/desativação e histórico de 14 códigos de integração
  - path: WEB/src/app/features/configuracao/modelo-agendamento/modelo-agendamento.component.ts
    note: Matriz de visibilidade e obrigatoriedade de campos do agendamento
  - path: API/SmartZ.API/Configuration/
    note: Todos os arquivos *Config.cs que compõem o startup da SmartZ.API
related:
  - frontend-telas-operacionais
  - devops-cicd-infraestrutura
  - integracoes-workers
---

## 1. Ambientes Frontend (`WEB/src/environments/`)

Todos os arquivos (`environment.ts`, `environment.debug.ts`, `environment.stg.ts`, `environment.prod.ts`) herdam `environmentCommon` via object spread e sobrescrevem apenas as chaves específicas do alvo (`environmentName`, `urlAPI`, `iaZeca`, `modoAutenticacao`).

**Grupos de chaves expostas (sem valores sensíveis):**

- **Runtime e Autenticação:** `environmentName`, `production`, `urlAPI`, `modoAutenticacao`, `entra` (`clientId`, `tenantId`, `apiScope`).
- **Serviços Auxiliares:** `urlBalanca`, `iaZeca`, `esriApiKey`.
- **Tema e Identidade Visual:** `logoCliente`, `paletaCores` (lida dinamicamente de CSS custom properties).

## 2. Telas de Configuração do Sistema (`WEB/src/app/features/configuracao/`)

| Tela / Módulo | O que Controla | Endpoints API |
|---|---|---|
| **`parametros-sistema`** | ~95 parâmetros globais (`CodigoParametro` enum): cores de calendário, modo de autenticação/AD/criptografia, SMTP, validação de CNH/motorista, regras de check-in/no-show, padrões de balança, kanban e checklists | `/api/v1/ParametroSistema` (`/{codigo}`, `/obter-modo-autenticacao`, `/criptografar-dados`) |
| **`funcionalidades-estabelecimento`** | **Feature toggles operacionais** por `EstabelecimentoId` + `recursoSistema` (`Agendamento`, `OrdemPesagem`, `OrdemPesagemFerroviaria`) + `tipoOperacao` + `tipoFluxo` + `materialId` (ex.: `classificacaoGraosNoFluxo`, `checklistVagao`, `calculoMultiSetaRegistroInicial`, `rumoIntegracao`, `sapFaturamentoFerroviarioProprio`) | `GET/PUT /api/v1/FuncionalidadesEstabelecimento/{estabelecimentoId}` e `.../lote` |
| **`central-integracoes`** | Liga/desliga e histórico auditado de **14 códigos de integração** (`sap-*`, `conecta-checklist`, `rumo-transbordo`, `tolflux-automacao`, `saomartinho-cadastros-frota`) agrupados em 6 categorias | `GET /api/v1/CentralIntegracoes/`, `/{codigo}/status`, `PUT /{codigo}/habilitacao`, `/{codigo}/historico` |
| **`modelo-agendamento`** | Matriz de campos dinâmicos (`exibir`, `obrigatorio`) por `modulo`, `campo` e `tipoOperacao` (`Ambos`, `Entrega`, `Coleta`) com salvamento em lote | `GET/PUT /api/v1/ModeloAgendamento` |
| **`iot/autonomo` e `iot/identificacao`** | Dispositivos autônomos e totens **TAA** (impressora, balança integrada, crachá/ZR1, facial, touch) e cadastro de tags/crachás **RFID** | `/api/v1/Autonomo` (`/dash-taa`, `/atualizarTAA/{id}`, `/{id}/capturar-peso`), `/api/v1/Identificacao` |
| **`mensageria-central`** | Hub com 6 sub-rotas: `modelos`, `canais` (Email/WhatsApp/InApp por estabelecimento), `disparos` (logs + **replay manual com justificativa**), `eventos`, `cadastros-escalation` e `workflow` (aprovação/cancelamento de instâncias de escalation) | `/api/v1/Mensageria/estabelecimentos/{id}/*`, `/api/v1/EscalationWorkflow/estabelecimentos/{id}/*` |

## 3. Subsistemas de Configuração da API (`API/SmartZ.API/Configuration/`)

| Arquivo | Responsabilidade no Startup |
|---|---|
| `APIConfig.cs` | Conversores JSON customizados (`NullableGuidJsonConverter`, `UsuarioCommandJsonConverter`), API Versioning (`v1`/`v2`), CORS, ForwardedHeaders e SignalR |
| `Authentication.cs` & `AutoatendimentoAuthenticationHandler.cs` | JWT Bearer (`smartz.token` + validação `Sessao` 24h), Entra ID opcional e esquema `SmartZ.Autoatendimento` |
| `IdentityConfig.cs` | DataProtection (`SmartZ`) e ASP.NET Core Identity (`IdentityErrorDescriberPtBR`) |
| `DependencyInjectionConfig.cs` | Registro central de opções (`CriptografiaDocumentoOptions`, `AutoatendimentoSettings`), repositórios e serviços |
| `ExternalApiHttpClientsConfig.cs` | Registro dinâmico de `HttpClient` a partir de `Integracao:*` com `BearerLoginAuthHandler` e Polly |
| `ImportacoesHangfireConfig.cs` & `ImportacoesHandlerConfig.cs` | Hangfire condicional (SQL Server, schema `HangFireImportacoes`, 8 processadores) e remoção de handlers em Oracle |
| `LocalizationConfig.cs` | `SharedResources` em 4 culturas (`pt-BR`, `en-US`, `es-ES`, `fr-FR`) via `Accept-Language` |
| `HealthChecksConfig.cs` & `MensageriaReadinessHealthCheck.cs` | Sondas de SQL Server, DbContext, Mensageria (ciclos Outbox/Disparo), Memória, Licença e Armazenamento |
| `SwaggerConfig.cs` | OpenAPI `v1`/`v2`, filtro `BearerAndHeadersOperationFilter` e Scalar UI em Development |
