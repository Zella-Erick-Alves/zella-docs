---
name: document-environment-configuration
description: Audita e atualiza a documentação de ambientes WEB (environments/*) e API (appsettings*.json, Options) no ZELLA-DOCS sem exposição de segredos.
---

# Skill: Documentar Configurações de Ambiente

1. Execute `npm run docs:config:scan` apontando para o repositório somente leitura `ZELLA`.
2. Verifique que **nenhum** valor real de senha, token, chave privada ou connection string foi gravado em `docs/generated/configuration/*.json`.
3. Atualize `docs/content/devops-ambientes-web-e-api.md` com eventuais novas chaves, divergências entre ambientes ou classes `*Options`.
4. Valide com `npm run docs:config:validate` e `npm run docs:check`.
