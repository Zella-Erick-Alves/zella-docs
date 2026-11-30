---
id: engenharia-manutencao-portal
title: Manutenção e Sincronização do ZELLA Docs
section: engenharia
order: 2
summary: Como detectar drift em relação ao repositório ZELLA, validar referências/Markdown/Mermaid e evoluir o portal sem sobrescrever conteúdo editorial.
tags:
  - manutencao
  - sincronizacao
  - drift
  - scripts
  - markdown
status: verified
audience: internal
sources:
  - path: AGENTS.md
    note: Política de evidência contínua sem assumir documentação automaticamente atualizada
related:
  - inicio-apresentacao
  - engenharia-governanca-sdd-agents
---

## Separação entre Conteúdo Editorial e Dados Extraídos

O **ZELLA Docs** separa rigorosamente:

1. **Conteúdo editorial revisado (`docs/content/*.md`):** explicações arquiteturais, decisões, diagramas Mermaid e textos curados manualmente. **Scripts automáticos nunca sobrescrevem esses arquivos.**
2. **Estado e inventários extraídos (`docs/inventory/source-state.json`, `docs/inventory/drift-report.md`):** commit Git analisado, branch, arquivos alterados no ZELLA e páginas potencialmente impactadas.
3. **Catálogos estruturados (`docs/catalogs/*.json`):** módulos, endpoints, ADRs e galeria de diagramas compilados no build para `public/docs/`.

## Comandos de Manutenção e Validação

Todos os comandos rodam localmente em Node.js sem depender de APIs externas de IA:

```bash
# 1. Compara o commit atual do ZELLA (../ZELLA ou --source <path>) com o commit documentado
#    e gera relatório de drift (docs/inventory/drift-report.md)
npm run docs:scan

# 2. Compila Markdown + frontmatter + catálogos para public/docs/ (manifest, páginas e busca)
npm run docs:build

# 3. Valida frontmatter, IDs únicos, links internos, sintaxe Mermaid, segredos e referências no ZELLA
npm run docs:check

# 4. Executa scan + build + check preservando todo conteúdo editorial
npm run docs:sync
```

### Informando um Caminho Customizado para o ZELLA

```bash
node scripts/documentation/docs-scan.mjs --source "C:\Users\erick.alves\Documents\GitHub\ZELLA"
```

## O que `npm run docs:check` Valida Automaticamente

- Frontmatter obrigatório (`id`, `title`, `section`, `order`, `summary`, `status`) em todas as páginas.
- Ausência de IDs duplicados, títulos vazios ou páginas sem corpo.
- Links internos (`/docs/<id>`) apontando para páginas existentes.
- Blocos Mermaid válidos (tipo de diagrama reconhecido e sem diretivas HTML/JS inseguras).
- Ausência de links `javascript:` ou padrões suspeitos de segredos/connection strings.
- Existência real de cada caminho listado em `sources:` quando o repositório ZELLA está acessível no disco.

## Como Adicionar Novas Páginas

1. Copie um template de `docs/templates/` (`architecture-page.md`, `module-page.md`, `integration-page.md`, `workflow-page.md` ou `adr-page.md`) para `docs/content/`.
2. Preencha os metadados YAML (`id`, `section`, `status` real e `sources`).
3. Execute `npm run docs:build && npm run docs:check`.
4. Verifique visualmente com `npm start` e rode `npm test`.
