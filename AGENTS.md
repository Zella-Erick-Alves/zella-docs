# Instruções do Repositório ZELLA-DOCS

## Identidade do Projeto

O **ZELLA Docs** (`ZELLA-DOCS`) é um portal independente de documentação técnica e arquitetura do sistema **ZELLA**, desenvolvido em **Angular 22** (Standalone Components, Signals, `OnPush`, TypeScript `strict`, SCSS) com conteúdo editorial em **Markdown** e diagramas **Mermaid**.

## Limites de Repositório

- **`../ZELLA`** é estritamente **somente leitura** (fonte de análise, referências e inventários). **Nunca** modifique arquivos do repositório original `ZELLA` a partir de tarefas deste portal.
- **`ZELLA-DOCS`** é o único repositório editável desta aplicação.
- **Nunca** copie credenciais, connection strings reais, tokens, chaves privadas ou dados pessoais.
- **Nunca** publique o portal automaticamente sem revisão de segurança e autorização operacional.

## Arquitetura e Padrões Obrigatórios

- **Organização feature-based** em `src/app/features/` com `core/`, `shared/` e `layout/` estritamente delimitados.
- **Três arquivos físicos obrigatórios por `@Component`:** `.ts` + `.html` (`templateUrl`) + `.scss` (`styleUrl`). **É proibido** usar `template` inline ou `styles` inline.
- **Interfaces e types separados:** é proibido declarar `interface` ou `type` nomeados em componentes, services, guards, interceptors ou rotas. Extraia para `*.model.ts` ou `*.types.ts` próximos à feature proprietária e use `import type`.
- **Documentação baseada em evidências:** todo documento em `docs/content/` exige frontmatter válido (schema Zod), referências ao código (`sources`) e status real (`verified`, `partial`, `proposed`, `pending-review`). Nunca sobrescreva conteúdo editorial com scripts de sincronização.
- **Matriz de Autorização WEB × API:** sempre que rotas, guards, claims, policies ou endpoints forem alterados no ZELLA, atualize os catálogos de segurança via `npm run docs:auth:scan`, `npm run docs:auth:validate` e `npm run docs:auth:report` (mantendo o ZELLA em modo somente leitura).
- **Catálogos Técnicos Automatizados:** mantenha sincronizados os catálogos de ambientes (`npm run docs:config:scan`), Modularização (`npm run docs:modules:scan`), Central de Escalation (`npm run docs:escalation:scan`), Minimal APIs/Mediator/Transações (`npm run docs:api:scan`) e Integrações Externas (`npm run docs:integrations:scan`), sempre validados pelo `npm run docs:check`.

## Governança

- Regras normativas: `.agents/rules/`
- Procedimentos especializados (skills): `.agents/skills/*/SKILL.md`
- Fluxos operacionais: `.agents/workflows/`

## Validação Obrigatória Antes de Concluir

```bash
npm run lint
npm run architecture:check
npm run docs:check
npm test
npm run build
```
