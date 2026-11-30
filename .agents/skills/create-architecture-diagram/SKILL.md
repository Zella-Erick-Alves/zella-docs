---
name: create-architecture-diagram
description: Cria diagramas Mermaid fundamentados no código ZELLA com acessibilidade e validação sintática.
---

# Skill: create-architecture-diagram

## Objetivo e Quando Utilizar
Utilize ao adicionar um diagrama em páginas Markdown (`docs/content/*.md`) ou na galeria (`docs/catalogs/diagrams.json`).

## Procedimento
1. Confirme cada nó e aresta no código real do `../ZELLA`.
2. Utilize apenas tipos Mermaid suportados (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`).
3. Evite HTML inline, scripts ou diagramas excessivamente grandes; forneça descrição textual acessível quando adicionar a `diagrams.json`.
4. Valide com `npm run docs:mermaid` e `npm run docs:build`.
