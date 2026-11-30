# Workflow: Atualizar Matriz de Autorização (WEB × API)

1. Confirmar que `../ZELLA` está limpo e será acessado somente em modo leitura.
2. Executar `npm run docs:auth:scan`.
3. Executar `npm run docs:auth:validate`.
4. Executar `npm run docs:auth:report`.
5. Executar `npm run docs:build && npm run docs:check && npm test`.
6. Revisar `docs/reports/security/AUTH-DOC-04-GAPS.md` para recomendações ao repositório `ZELLA`.
