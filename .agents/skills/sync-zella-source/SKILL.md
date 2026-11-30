---
name: sync-zella-source
description: Executa detecção de drift e sincronização segura a partir de ../ZELLA sem modificar o repositório original nem sobrescrever conteúdo editorial.
---

# Skill: sync-zella-source

## Objetivo e Quando Utilizar
Utilize quando houver novos commits no repositório `ZELLA` e for necessário verificar páginas potencialmente desatualizadas.

## Procedimento
1. Confirme que `../ZELLA` será acessado apenas em modo leitura.
2. Execute `npm run docs:scan` (ou passe `--source <caminho>`).
3. Revise `docs/inventory/drift-report.md` para identificar páginas impactadas.
4. Execute `npm run docs:sync` para reconstruir `public/docs/` e validar todas as referências sem sobrescrever `docs/content/*.md`.
5. Atualize manualmente apenas as páginas editoriais afetadas após revisar as evidências no código.
