---
id: seguranca-claims-permissoes
title: Claims, Permissões, Roles, Policies e Matriz WEB × API
section: seguranca
order: 2
summary: Mapeamento completo dos mecanismos de autorização no WEB e na API do ZELLA, isolamento contextual por estabelecimento, fluxo de autorização e acesso ao catálogo interativo.
tags:
  - seguranca
  - claims
  - permissoes
  - policies
  - guards
  - matriz
status: verified
audience: internal
sources:
  - path: API/SmartZ.API/Extensions/Claims/ClaimsEndpointFilterExtensions.cs
    symbol: RequireClaimPermission
    note: Minimal API IEndpointFilter para validação de claims (substring e exata)
  - path: API/SmartZ.API/Extensions/Claims/CustomAuthorization.cs
    symbol: ValidateUserClaimsAsync
    note: Resolução de claims via PerfilAcesso com IMemoryCache de 5 minutos
  - path: API/SmartZ.Application/Common/Authorization/EscopoVisualizacaoUsuario.cs
    symbol: EscopoVisualizacaoUsuario
    note: Isolamento contextual por Estabelecimento, Cliente, Fornecedor, Transportador e Material
  - path: WEB/src/app/core/guards/base.guard.ts
    symbol: BaseGuard
    note: Validação de data.claims[0] e menu retornado por GET /api/v1/Usuario/ObterMenu
  - path: WEB/src/app/shared/services/claim-helper.service.ts
    symbol: ClaimHelperService
    note: validarClaims, deveDesabilitarFormulario, obterClaimDaRota e possuiPermissaoNaRota
related:
  - seguranca-autenticacao-autorizacao
  - arquitetura-web-e-api-integrados
---

## Acesso aos Catálogos Interativos

Os dados reais extraídos automaticamente de `ZELLA/WEB` e `ZELLA/API` estão disponíveis em três visões navegáveis:

- [Catálogo de Claims, Policies, Roles e Regras Contextuais](/seguranca/claims) — **136 permissões** com usos detalhados no WEB e na API.
- [Matriz Cruzada WEB × API](/seguranca/matriz) — **297 relações** com linhas expansíveis e busca por tela, endpoint, módulo, claim ou Command/Query.
- [Divergências e Achados de Autorização](/seguranca/divergencias) — **17 achados** classificados por severidade (`HIGH`, `MEDIUM`, `LOW`, `INFO`).

## Arquitetura Real de Autorização no ZELLA

Diferente de implementações baseadas em `IAuthorizationHandler` ou diretivas Angular customizadas, o ZELLA utiliza um modelo próprio comprovado no código:

| Camada | Mecanismo Real Implementado | Evidência |
|---|---|---|
| **Definição de Claims** | Tabela `ClaimPerfilAcesso` (`ClaimType`, `ClaimValue` separado por vírgula) + seeding dinâmico sobre entidades `Entity` em `ModelBuilderExtensions.CarregaPerfilAcessoADM` + `ClaimTipoDocumento` (`DocumentoAnexo.Tipo.<guid>`) | `API/SmartZ.Domain/Models/Seguranca/ClaimPerfilAcesso.cs` |
| **JWT** | `JwtTokenGenerator` emite apenas identidade (`NameIdentifier`, `Email`, `Name`, `sub`); claims de permissão são resolvidas do banco/cache (`UserClaims_{userId}`, 5 min) | `API/SmartZ.API/Services/Seguranca/JwtTokenGenerator.cs` |
| **ASP.NET Policies** | Apenas **1 policy** registrada (`AutoatendimentoAgendamento`, exigindo esquema `SmartZ.Autoatendimento` + `smartz.action.scope = appointment:create:self`). Zero `IAuthorizationHandler` e zero `FallbackPolicy`. | `API/SmartZ.API/Configuration/Authentication.cs` |
| **API Endpoints** | Minimal API `IEndpointFilter`: `.RequireClaimPermission(...)` (substring `Contains`, suportando alternativas `OR`), `.RequireExactClaimPermission(...)`, `.AddEndpointFilter<PerfilIaEndpointFilter>()` | `API/SmartZ.API/Extensions/Claims/ClaimsEndpointFilterExtensions.cs` |
| **Isolamento Contextual** | `EscopoVisualizacaoUsuario` + flags `TodosEstabelecimentos`, `TodosClientes`, `TodosFornecedores`, `TodosTransportadores`, `TodosMateriais` em **108 arquivos** da `Application` | `API/SmartZ.Application/Common/Authorization/EscopoVisualizacaoUsuario.cs` |
| **WEB Rotas & Menus** | 5 Guards (`DefaultGuard`, `BaseGuard`, `monitoramentoCentralGuard`, `ImportacoesAcessoGuard`, `MenuDashboardGuard`), 270 ocorrências `data.claims: [{ nome, valor }]` e filtro de menu via `GET /api/v1/Usuario/ObterMenu` | `WEB/src/app/core/guards/base.guard.ts` |
| **WEB UI (Botões & Campos)** | Zero diretivas customizadas; enforcement centralizado em `ClaimHelperService`, `BaseFormComponent.setValidationForm` (desabilita `FormGroup`), `ListarBaseComponent`, `HeaderListagemComponent` e `CrudFooterComponent` | `WEB/src/app/shared/services/claim-helper.service.ts` |

## Fluxo Completo de Autorização (WEB → API → Application)

```mermaid Fluxo Real de Autorização no ZELLA
flowchart TD
  U["Usuário autenticado (cookie smartz.token)"] --> G{"DefaultGuard / BaseGuard"}
  G -->|"Sem sessão"| L["Redireciona /autenticacao/login"]
  G -->|"Sem data.claims[0] ou fora de ObterMenu"| D["Redireciona /acesso-nao-permitido"]
  G -->|"Autorizado"| T["Tela Angular (Feature)"]
  T --> UI{"ClaimHelperService / BaseForm / CrudFooter"}
  UI -->|"HIDDEN / DISABLED"| F["Botão oculto ou FormGroup desabilitado"]
  UI -->|"Permitido"| H["HttpClient (withCredentials: true)"]
  H --> A{"SmartZ.API: JwtBearer + OnTokenValidated (Sessao)"}
  A -->|"401"| R["errorInterceptor -> refresh token"]
  A -->|"Autenticado"| E{"RequireClaimPermission / Policy / PerfilIaFilter"}
  E -->|"403"| P["RFC 9457 Problem Details (403)"]
  E -->|"Permitido"| S["Application Handler + EscopoVisualizacaoUsuario"]
  S --> OK["Execução autorizada no escopo do estabelecimento"]
```

## Principais Divergências Confirmadas no Código

1. **`DigitalTwinHub` sem `[Authorize]`:** único hub SignalR sem atributo declarativo de autenticação.
2. **49 rotas sem metadata explícita:** por não existir `FallbackPolicy`, rotas sem `.RequireAuthorization()` ou `.AllowAnonymous()` exigem revisão semântica (parte usa headers customizados como `X-SmartZ-Integration-Key` no Blip).
3. **`IsInRole` vs JWT sem roles:** `TiposMovimentacaoEndpoints.cs` consulta `IUsuarioAPI.ValidarPermissao("ADMINISTRADOR_...")`, mas `JwtTokenGenerator` não inclui claims de role.
4. **Comparação por substring e assimetria `SmartzAdm`:** `BaseGuard` e `ValidateUserClaimsAsync` usam `includes`/`Contains`, e `BaseFormComponent.verificarClaim` não aplica bypass `SmartzAdm` como `ClaimHelperService.validarClaims`.
