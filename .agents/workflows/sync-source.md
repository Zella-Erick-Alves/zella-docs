# Workflow: Sincronização com ZELLA

1. Executar `npm run docs:scan` para comparar o commit atual de `../ZELLA` com `docs/inventory/source-state.json`.
2. Inspecionar `docs/inventory/drift-report.md`.
3. Revisar manualmente apenas as páginas editoriais impactadas (nunca sobrescrever automaticamente).
4. Executar `npm run docs:sync` e `npm test`.
