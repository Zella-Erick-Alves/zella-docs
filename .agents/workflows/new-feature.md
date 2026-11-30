# Workflow: Nova Feature no ZELLA-DOCS

1. Ler `AGENTS.md` e `.agents/rules/feature-based.md`, `angular-components.md`, `typescript-models.md`.
2. Criar a pasta em `src/app/features/<nome>/` com modelos em `models/` e componentes em 3 arquivos (`.ts`, `.html`, `.scss`).
3. Registrar a rota lazy-loaded em `src/app/app.routes.ts`.
4. Criar testes unitários `*.spec.ts`.
5. Executar `npm run lint && npm run architecture:check && npm test && npm run build`.
