# Regras de Organização Feature-Based

## Como Criar ou Evoluir uma Feature

1. Crie o diretório em `src/app/features/<nome-feature>/`.
2. Mantenha componentes, páginas, services específicos e `models/` dentro da própria feature.
3. Não crie diretórios vazios apenas para cumprir uma árvore ilustrativa.
4. Registre a rota em `src/app/app.routes.ts` usando `loadComponent` (lazy loading).
5. Não mova um modelo ou componente para `shared/` apenas porque é usado em dois arquivos da mesma feature; compartilhe em `shared/` somente quando houver reuso genuíno entre features distintas.
6. Adicione testes unitários `*.spec.ts` junto aos arquivos da feature.
7. Valide fronteiras e ausência de ciclos com `npm run architecture:check`.
