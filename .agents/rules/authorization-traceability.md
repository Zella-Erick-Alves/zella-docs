# Regras de Rastreabilidade de Autorização e Segurança Documental

## Princípios Obrigatórios

1. **Nunca crie claims, roles ou policies fictícias** no catálogo real (`docs/generated/security/*.json`).
2. **Distinga visibilidade de UI de autorização efetiva:** ocultar ou desabilitar um botão no WEB (`HIDDEN` / `DISABLED`) nunca comprova proteção na API.
3. **Distinga acesso público intencional de ausência de metadata:** rotas sem `.RequireAuthorization()` e sem `.AllowAnonymous()` devem ser classificadas como `REQUER_REVISAO_SEMANTICA`, sem alterar automaticamente o repositório `ZELLA`.
4. **Rastreabilidade por evidência:** toda entrada na Matriz WEB × API deve registrar arquivo de origem, linha (quando disponível) e classificação explícita (`ALIGNED`, `INTENTIONALLY_DIFFERENT`, `NEEDS_REVIEW`, `API_AUTHORIZATION_NOT_FOUND`, `WEB_AUTHORIZATION_NOT_FOUND`, `DYNAMIC_AUTHORIZATION`, `UNRESOLVED_MAPPING`).
5. **Não bloqueie o build por autorizações dinâmicas:** `npm run docs:auth:validate` bloqueia apenas erros estruturais do catálogo (schema Zod, IDs duplicados, arquivos ausentes). Divergências semânticas são registradas em `authorization-findings.json` e `docs/reports/security/AUTH-DOC-04-GAPS.md`.
