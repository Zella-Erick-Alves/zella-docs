# Regras de Componentes Angular

## Padrão Obrigatório de 3 Arquivos

Todo `@Component` em `src/app/` **DEVE** possuir três arquivos físicos separados com o mesmo nome-base:

- `<nome>.component.ts` (ou `app.ts` na raiz)
- `<nome>.component.html` referenciado via `templateUrl`
- `<nome>.component.scss` referenciado via `styleUrl`

### Proibições (Validadas via AST em `npm run architecture:check`)

- `template` inline em `@Component`.
- `styles` inline em `@Component`.
- HTML ou CSS/SCSS embutido em strings/template literals dentro de `.ts`.
- `templateUrl` ou `styleUrl` apontando para outra feature ou nome-base divergente.

## Convenções Angular 22

- **Standalone Components** obrigatórios (`standalone: true`).
- **`ChangeDetectionStrategy.OnPush`** obrigatório em todos os componentes.
- **Signals** (`signal`, `computed`, `input`, `output`, `effect`, `viewChild`) para estado reativo.
- **Injeção de dependências** via `inject()`.
- **Schematics CLI:** `angular.json` está configurado com `inlineTemplate: false`, `inlineStyle: false`, `style: "scss"`, `changeDetection: "OnPush"`.
- **Acessibilidade:** seguir todas as regras `@angular-eslint/template/accessibility` sem emojis na navegação técnica.
