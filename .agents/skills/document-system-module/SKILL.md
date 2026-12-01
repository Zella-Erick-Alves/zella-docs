---
name: document-system-module
description: Atualiza a documentação e o catálogo do submenu funcional Modularização (WEB + API + consumidores Application) no ZELLA-DOCS.
---

# Skill: Documentar Submenu Modularização

1. Inspecione `WEB/src/app/shared/layout/app.menu.service.ts` (grupo `modularizacao`) e os endpoints correspondentes na `SmartZ.API` (somente leitura no `ZELLA`).
2. Execute `npm run docs:modules:scan` para regenerar `docs/generated/modularization/{settings-catalog,consumers}.json`.
3. Atualize `docs/content/arquitetura-modularizacao-sistema.md` e `docs/content/arquitetura-funcionalidades-estabelecimento.md` quando houver novas flags ou subitens.
4. Valide com `npm run docs:modules:validate` e `npm run docs:check`.
