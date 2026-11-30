---
name: map-authorization-claims
description: Extrai, valida e atualiza o catálogo de claims, policies, roles e a Matriz WEB x API no ZELLA-DOCS a partir do repositório ZELLA (somente leitura).
---

# Skill: map-authorization-claims

## Objetivo e Quando Utilizar
Utilize ao atualizar a rastreabilidade de segurança (`Segurança -> Claims e Permissões`) após alterações em rotas Angular, Guards, `ClaimHelperService`, Minimal APIs, `RequireClaimPermission` ou isolamento em `SmartZ.Application`.

## Procedimento
1. Confirme que `../ZELLA` será acessado exclusivamente em modo leitura.
2. Execute `npm run docs:auth:scan` para atualizar `docs/generated/security/*.json`.
3. Execute `npm run docs:auth:validate` para verificar integridade estrutural (Zod + IDs únicos).
4. Execute `npm run docs:auth:report` para regenerar `docs/reports/security/AUTH-DOC-01..05.md`.
5. Execute `npm run docs:build` para publicar os JSONs em `public/docs/security/` e atualizar `search-index.json`.
6. Revise novos achados em `AUTH-DOC-04-GAPS.md` sem modificar o repositório `ZELLA`.

## Validações
- `npm run docs:auth:validate`
- `npm run test:scripts`
- `npm run docs:check`
