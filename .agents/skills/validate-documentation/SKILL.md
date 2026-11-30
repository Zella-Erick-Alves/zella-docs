---
name: validate-documentation
description: Executa toda a suíte automatizada de validação documental, arquitetural, lint, testes e build do ZELLA-DOCS.
---

# Skill: validate-documentation

## Procedimento
1. Execute `npm run docs:check` (ou `npm run docs:check:local` se `../ZELLA` não estiver presente).
2. Execute `npm run architecture:check`.
3. Execute `npm run lint`.
4. Execute `npm test`.
5. Execute `npm run build`.
6. Reporte cada comando, resultado real e qualquer limitação observada.
