# AUTH-DOC-04 — Divergências e Achados de Autorização

Total de registros: **17**

## [HIGH] FIND-HUB-DIGITALTWINHUB — Hub SignalR "DigitalTwinHub" sem atributo [Authorize]

- **Categoria:** SignalR sem [Authorize]
- **Evidência:** `API/SmartZ.API/Hubs/DigitalTwinHub.cs`
- **Descrição:** O hub DigitalTwinHub não declara [Authorize], diferentemente dos demais hubs SignalR do sistema.
- **Recomendação:** Avaliar adição de [Authorize] e validação de acesso ao EstabelecimentoId no método JoinEstabelecimentoGroup no repositório ZELLA.

## [HIGH] FIND-API-NOAUTH-AUTENTICACAOENDPOINTS — AutenticacaoEndpoints: 13 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Configuracao/AutenticacaoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v1/Autenticacao/inscrever, GET /api/v1/Autenticacao/verifica-email/{email}, GET /api/v1/Autenticacao/obter-usuario-id/{id:guid}, POST /api/v1/Autenticacao/cadastrar-mobile, POST /api/v1/Autenticacao/criar-usuarios....
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [HIGH] FIND-API-NOAUTH-DASHBOARDINDICADORESPERFORMANCEENDPOINTS — DashboardIndicadoresPerformanceEndpoints: 1 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Dashboards/DashboardIndicadoresPerformanceEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: GET /api/v1/DashboardIndicadoresPerformance/ObterDistribuicaoG2G.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-SEFAZENDPOINTS — SefazEndpoints: 2 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Documentos/SefazEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v1/Sefaz/consultar-nfe, POST /api/v1/Sefaz/consultar-cte.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-VAGOESENDPOINTS.IMPORTACAO — VagoesEndpoints.Importacao: 1 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Frota/VagoesEndpoints.Importacao.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /importar.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-CRIARSOLICITACAOFATURAMENTOSAPFERROVIARIOENDPOINTS — CriarSolicitacaoFaturamentoSapFerroviarioEndpoints: 1 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/CriarSolicitacaoFaturamentoSapFerroviarioEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v2/integracao/sap/faturamento-ferroviario-proprio/operacoes/{operacaoId:guid}/solicitacoes.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-FATURAMENTOFERROVIARIODIAGNOSTICOENDPOINTS — FaturamentoFerroviarioDiagnosticoEndpoints: 5 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/FaturamentoFerroviarioDiagnosticoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v2/integracao/sap/faturamento-ferroviario-proprio/solicitacoes/{id:guid}/ordens-venda/{envioId:guid}/reenviar, POST /api/v2/integracao/sap/faturamento-ferroviario-proprio/solicitacoes/{id:guid}/ordens-venda/{envioId:guid}/conciliar, GET /api/v2/integracao/sap/faturamento-ferroviario-proprio/{operacaoId:guid}/diagnostico, GET /api/v2/integracao/sap/faturamento-ferroviario-proprio/operacoes/{operacaoId:guid}/reenvio, POST /api/v2/integracao/sap/faturamento-ferroviario-proprio/operacoes/{operacaoId:guid}/reenviar.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-INTEGRAAGENDAMENTOENDPOINTS — IntegraAgendamentoEndpoints: 2 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/IntegraAgendamentoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v1/integracao/agendamento, PUT /api/v1/integracao/agendamento.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-INTEGRACAOBLIPAUTOATENDIMENTOENDPOINTS — IntegracaoBlipAutoatendimentoEndpoints: 1 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/IntegracaoBlipAutoatendimentoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v1/integracoes/blip/autoatendimento/agendamento/convites.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-INTEGRATAAENDPOINTS — IntegraTAAEndpoints: 1 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/IntegraTAAEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: POST /api/v1/IntegraTAA.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-AGENDAMENTOHISTORICOENDPOINTS — AgendamentoHistoricoEndpoints: 9 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Integracao/V2/AgendamentoHistoricoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: GET /api/v2/integracao/agendamento-historico/Rastreamento, GET /api/v2/integracao/agendamento-historico/HistoricoAgendamento, POST /api/v2/integracao/agendamento-historico/HistoricoAgendamentoRastreamento, GET /api/v2/integracao/agendamento-historico/ReprocessarHistoricoAgendamentoRastreamento, POST /api/v2/integracao/agendamento-historico/Consumir....
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-AGENDAMENTOENDPOINTS — AgendamentoEndpoints: 4 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Logistica/AgendamentoEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: GET /checklist/{agendamentoId:guid}, PUT /ValidarFluxoProcesso, GET /exportar-csv, POST /estabelecimento-metricas.
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-API-NOAUTH-PARAMETROSSISTEMAENDPOINTS — ParametrosSistemaEndpoints: 9 rota(s) sem RequireAuthorization/AllowAnonymous

- **Categoria:** Endpoint sem metadata explícita de autorização
- **Evidência:** `API/SmartZ.API/Endpoints/Sistema/ParametrosSistemaEndpoints.cs`
- **Descrição:** Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: GET /api/v1/ParametroSistema, POST /api/v1/ParametroSistema/pesquisa, GET /api/v1/ParametroSistema/{id:guid}, GET /api/v1/ParametroSistema/{codigo}, POST /api/v1/ParametroSistema....
- **Recomendação:** Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.

## [MEDIUM] FIND-ROLE-JWT-MISMATCH — TiposMovimentacaoEndpoints usa IsInRole sem roles emitidas no JwtTokenGenerator

- **Categoria:** Role vs JWT
- **Evidência:** `API/SmartZ.API/Endpoints/Processos/TiposMovimentacaoEndpoints.cs`
- **Descrição:** TiposMovimentacaoEndpoints.cs chama IUsuarioAPI.ValidarPermissao("ADMINISTRADOR_SAOMARTINHO"/"ADMINISTRADOR_ZELLA"), que delega para HttpContext.User.IsInRole, porém JwtTokenGenerator emite apenas claims de identidade (NameIdentifier/Email/Name/sub).
- **Recomendação:** Padronizar a verificação usando RequireClaimPermission ou confirmar se o fluxo entra por outro provedor de identidade.

## [LOW] FIND-SUBSTRING-CLAIM-MATCH — Comparação por substring (Contains / includes) em BaseGuard e CustomAuthorization

- **Categoria:** Matching de Claims
- **Evidência:** `API/SmartZ.API/Extensions/Claims/CustomAuthorization.cs`
- **Descrição:** BaseGuard.ValidateClaims (WEB) e CustomAuthorization.ValidateUserClaimsAsync (API) verificam claimValue por substring (includes/Contains), enquanto RequireExactClaimPermission faz comparação exata.
- **Recomendação:** Preferir comparação por token exato separado por vírgula (como em ClaimHelperService.validarClaims) ou RequireExactClaimPermission.

## [LOW] FIND-WEB-SMARTZADM-ASYMMETRY — BaseFormComponent.verificarClaim não aplica bypass SmartzAdm (diferente de ClaimHelperService.validarClaims)

- **Categoria:** Divergência interna WEB
- **Evidência:** `WEB/src/app/shared/base-form.component.ts`
- **Descrição:** ClaimHelperService.validarClaims retorna true quando o usuário possui SmartzAdm na claim, mas BaseFormComponent.verificarClaim exige correspondência exata do valor sem checar SmartzAdm.
- **Recomendação:** Unificar a verificação no ClaimHelperService no repositório ZELLA.

## [INFO] FIND-MATRIX-WEB-ONLY — 46 claim(s) encontradas no WEB sem RequireClaimPermission direta correspondente na API

- **Categoria:** Mapeamento WEB × API
- **Evidência:** `docs/generated/security/authorization-matrix.json`
- **Descrição:** Algumas claims utilizadas em rotas ou botões do WEB não apareceram em chamadas RequireClaimPermission estáticas na API (podem usar nome diferente no backend, checagem dinâmica ou perfil).
- **Recomendação:** Revisar os itens marcados como API_AUTHORIZATION_NOT_FOUND na Matriz WEB × API.
