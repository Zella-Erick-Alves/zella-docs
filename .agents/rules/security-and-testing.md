# Regras de Segurança e Testes

## Segurança Documental e de Renderização

- **Proibido** incluir credenciais, senhas, connection strings reais, tokens Bearer/JWT, certificados privados ou dados pessoais em exemplos ou catálogos.
- **Proibido** renderizar HTML não sanitizado; toda saída Markdown passa por `DOMPurify` com allowlist restrita e bloqueio de `javascript:`/`data:`/`vbscript:`.
- **Proibido** implementar autenticação fictícia apenas no frontend para simular proteção de conteúdo interno.

## Estratégia de Testes Obrigatória

- Alterações em serviços (`MarkdownService`, `SearchService`, `ThemeService`, `DocsDataService`) ou páginas exigem testes Vitest (`*.spec.ts`).
- Alterações em scripts documentais exigem testes em `scripts/documentation/docs-pipeline.test.mjs`.
- Alterações em regras arquiteturais exigem testes de regressão em `scripts/architecture/architecture-check.test.mjs`.
- Execute `npm run lint && npm run architecture:check && npm run docs:check && npm test && npm run build` antes de concluir.
