# Workflow: Nova Página de Documentação

1. Localizar a fonte real no repositório `../ZELLA` (somente leitura) e confirmar evidências.
2. Copiar um template de `docs/templates/` para `docs/content/<id>.md`.
3. Preencher frontmatter YAML válido (Zod), status real, `sources` e diagramas Mermaid quando úteis.
4. Executar `npm run docs:build && npm run docs:check`.
5. Verificar no portal local com `npm start` e rodar `npm test`.
