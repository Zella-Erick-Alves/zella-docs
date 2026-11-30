# Regras de Documentação, Markdown, Mermaid e Rastreabilidade

## Frontmatter Obrigatório (Validado por Zod)

Todo arquivo em `docs/content/*.md` deve iniciar com YAML frontmatter contendo:

- `id` (kebab-case único, ex.: `backend-application-cqrs`)
- `title` (mín. 3 caracteres)
- `section` (`inicio`, `arquitetura`, `frontend`, `backend`, `integracoes`, `observabilidade`, `seguranca`, `devops`, `qualidade`, `engenharia`)
- `order` (inteiro não negativo)
- `summary` (mín. 10 caracteres)
- `status` (`verified`, `partial`, `proposed`, `pending-review`)
- `audience` (`internal` ou `public`)
- `sources` (lista de `{ path, symbol?, note? }` apontando para arquivos reais do `ZELLA`)

## Estados Documentais e Evidências

- Nunca marque como `verified` conteúdo sem evidência direta no código ou configuração.
- Nunca apresente ADR `proposed` (ex.: `ADR-PROP-ARQ-CQRS-CONTRACTS`) como decisão aprovada.
- Separe conteúdo **editorial** (`docs/content/*.md`) de dados **gerados** (`public/docs/`, `docs/inventory/drift-report.md`). Scripts de sincronização não devem sobrescrever arquivos editoriais.

## Mermaid e Segurança

- Tipos suportados: `flowchart`, `graph`, `sequenceDiagram`, `stateDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `xychart-beta`.
- Renderização sempre com `securityLevel: 'strict'` e sem tags `<script>`, `javascript:` ou handlers inline.
- Valide sempre via `npm run docs:check` (que executa `markdownlint-cli2`, Zod frontmatter, links internos, Mermaid, segredos e referências no ZELLA).
