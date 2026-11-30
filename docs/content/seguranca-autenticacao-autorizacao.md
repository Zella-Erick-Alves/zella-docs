---
id: seguranca-autenticacao-autorizacao
title: Segurança, Autenticação e Autorização
section: seguranca
order: 1
summary: JWT Bearer via cookie HttpOnly, validação de sessão ativa no banco, esquema Autoatendimento, Entra opcional, RBAC por claims, isolamento e lacunas registradas.
tags:
  - seguranca
  - jwt
  - rbac
  - claims
  - autenticacao
status: partial
audience: internal
sources:
  - path: API/SmartZ.API/Configuration/Authentication.cs
    note: Esquemas JwtBearer, Entra opcional e Autoatendimento + OnTokenValidated
  - path: API/SmartZ.API/Extensions/Claims/ClaimsEndpointFilterExtensions.cs
    symbol: RequireClaimPermission
    note: Filtro server-side de autorização por claims nos Minimal APIs
  - path: docs/architecture/security.md
    note: Regras de sessão 24h, fail-closed, logout e limites de configuração
  - path: API/SmartZ.Data/Interceptors/AuditLogInterceptor.cs
    note: Sanitização de logs CRUD com RegistroLogSanitizer
related:
  - frontend-arquitetura-angular
  - backend-smartz-api
  - devops-cicd-infraestrutura
---

## Esquemas de Autenticação (`Authentication.cs`)

1. **Esquema padrão (`JwtBearer`):** valida assinatura simétrica HS256 (`AuthenticationSettings:ChaveCriptografia`), issuer, audience e `RequireHttpsMetadata = true`.
   - Origem do token: header `Authorization: Bearer`, cookie `smartz.token` (`HttpOnly`, enviado automaticamente pelo `authInterceptor` do WEB com `withCredentials: true`), ou query string `access_token` (exclusivamente para SignalR em `/hubs/importacao-regra-codif`).
   - **Validação de sessão ativa (`OnTokenValidated`):** verifica o token contra a entidade `Sessao` persistida (janela de 24h, comparação em memória para compatibilidade CLOB entre providers). Em indisponibilidade do banco, falha de forma fechada (*fail-closed*).
   - **Logout:** limpa `Sessao.Token` (preservando o registro para integridade de FK da tabela `Transacao`) e remove o cookie.
2. **Microsoft Entra ID (`Entra`, opcional):** registrado apenas quando `Entra:TenantId` e `Entra:Audience` estão configurados.
3. **Autoatendimento (`Autoatendimento`):** `AutoatendimentoAuthenticationHandler` dedicado + policy exigindo usuário autenticado e claim `smartz.action.scope = appointment:create:self`.
4. **MFA & Active Directory:** fluxo de TOTP disponível no WEB (`configurar-mfa`) e autenticação de domínio via `AutenticadorDominio` (`System.DirectoryServices.AccountManagement`).

## Autorização, Claims e Isolamento de Dados

- **Server-side RBAC:** todos os endpoints protegidos usam `.RequireAuthorization()` e `.RequireClaimPermission(...)` (`ClaimsEndpointFilterExtensions`), retornando `401`/`403` em Problem Details via `UseStatusCodePages`.
- **Frontend Guards:** `DefaultGuard` / `BaseGuard` validam `usuarioAtual`, flag `precisaRedefinirSenha` e claims/rotas do menu (`UsuarioService.getMenu()`), redirecionando para `/acesso-nao-permitido` — sempre como camada de UX complementar à autorização server-side.
- **Isolamento por Estabelecimento:** a regra normativa em `.agents/rules/workspace-rules.md` exige derivar identidade e estabelecimento do contexto autenticado/rota e **nunca** confiar cegamente em IDs vindos do body. `SessionService` no WEB mantém listas de estabelecimentos, transportadoras e fornecedores permitidos.
- **Criptografia de Documentos:** provisionamento automatizado de chaves/certificados Windows via `API/deploy/criptografia/Gerenciar-CriptografiaDocumentos.ps1` (segredo `SMARTZ_DOCUMENTOS_PFX_SENHA`).
- **Sanitização de Logs:** `RegistroLogSanitizer` no `AuditLogInterceptor` sanitiza dados sensíveis antes da gravação em `SMARTZ.RegistroLog`.

## Lacunas e Pendências de Segurança Registradas

Conforme os critérios deste portal, lacunas identificadas no código/workflows são registradas como pendências e não como controles garantidos:

1. **Webhooks hardcoded em workflows de deploy:** os 4 arquivos `.github/workflows/pipeline-{prd,stg}-{api,web}.yml` contêm URLs inline de Microsoft Teams / Power Automate fora de `secrets.*`.
2. **Endpoints administrativos e diagnósticos:** `/api/v1/HealthCheck*` e `/api/v1/observability` são `AllowAnonymous` (necessário verificar restrição de rede/reverse proxy em produção).
3. **Auditoria de atores em background (`ADR-PROP-TX-04`):** `IUsuarioAPI` e `AuditLogInterceptor` ainda não foram totalmente migrados para `TransactionExecutionContext` devido a `Entity.UsuarioCriacao` (Guid não anulável) e `Transacao.SessaoId` obrigatório.
4. **Revisão antes de publicação externa deste portal:** o **ZELLA Docs** contém detalhes internos da arquitetura e está preparado exclusivamente para uso local/interno; não possui autenticação fictícia no frontend.
