# Regras de TypeScript, Interfaces, Types e Models

## Separação Obrigatória de Tipos

**É proibido** declarar `interface` ou `type` nomeados dentro de:

- Componentes (`*.component.ts`, `app.ts`)
- Services (`*.service.ts`)
- Guards, Interceptors, Resolvers, Rotas e Utilitários

Essa regra é imposta automaticamente por AST em `npm run architecture:check`.

## Onde Posicionar Modelos e Tipos

| Escopo | Localização | Convenção de Nome |
|---|---|---|
| Específico de uma feature | `src/app/features/<feature>/models/` ou `types/` | `*.model.ts`, `*.types.ts`, `*.enum.ts` |
| Compartilhado entre múltiplas features | `src/app/shared/models/` | `*.model.ts`, `*.types.ts` |
| Global da aplicação / infraestrutura | `src/app/core/models/` ou `src/app/core/types/` | `*.model.ts`, `*.types.ts` |

## Boas Práticas

- Evite arquivos monolíticos gigantes (`models.ts`, `interfaces.ts`) agrupando conceitos não relacionados.
- Prefira `import type { ... }` para importações exclusivas de tempo de compilação.
- Mantenha `strict: true` no `tsconfig.json`; evite `any`.
