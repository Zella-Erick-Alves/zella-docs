---
id: frontend-i18n-acessibilidade
title: Traduções (i18n) e Acessibilidade (a11y)
section: frontend
order: 6
summary: Padrão normativo de localização em 4 idiomas (Transloco no WEB e SharedResources na API), validação automatizada i18n:validate e requisitos de acessibilidade (a11y).
tags:
  - i18n
  - transloco
  - acessibilidade
  - a11y
  - localizacao
status: verified
audience: internal
sources:
  - path: .agents/rules/workspace-rules.md
    note: Seção normativa Localização e traduções (v2.1.0, 2026-11-30)
  - path: docs/architecture/localization.md
    note: Guia de convenções de localização em 4 idiomas
  - path: WEB/src/app/app.config.ts
    note: provideTransloco (pt, en, es, fr) e TranslocoHttpLoader
  - path: WEB/tools/localization/validate-resources.js
    note: Validador automatizado de paridade entre os 4 idiomas (npm --prefix WEB run i18n:validate)
  - path: .agents/skills/validar-acessibilidade-a11y/SKILL.md
    note: Checklist de auditoria de acessibilidade Angular
related:
  - frontend-arquitetura-angular
  - engenharia-padroes-estilo-commits
---

## 1. Localização (i18n) em 4 Idiomas Obrigatórios

Desde a versão **2.1.0** de `.agents/rules/workspace-rules.md`, **todo texto visível ao usuário** no ZELLA deve ser localizado com paridade completa entre **4 idiomas**:

- **Frontend (`WEB/`):** `@jsverse/transloco` carregando `WEB/public/i18n/{pt,en,es,fr}.json` (enviando header `Accept-Language` via `languageInterceptor`).
- **Backend (`API/`):** `IStringLocalizer<SharedResources>` sobre `API/SmartZ.Domain/Resources/SharedResources.{pt-BR,en-US,es-ES,fr-FR}.resx`.
- **Ordem obrigatória no pipeline HTTP:** `app.UseLocalization()` deve permanecer **antes** de `app.UseExceptionHandler()` para traduzir validações e erros Problem Details.

### Exemplos Reais — Frontend Angular (Correto vs. Incorreto)

```html
<!-- INCORRETO: texto literal no template ou em atributo a11y -->
<button type="button" aria-label="Salvar registro" pTooltip="Salvar">Salvar</button>

<!-- CORRETO: tudo via pipe transloco (incluindo aria-label, title, alt, placeholder e pTooltip) -->
<button
  type="button"
  [attr.aria-label]="'common.salvarRegistro' | transloco"
  [pTooltip]="'common.salvar' | transloco"
>
  {{ 'common.salvar' | transloco }}
</button>
```

```typescript
// CORRETO em arquivos .ts (toasts, confirmações e alertas)
const mensagem = this.translocoService.translate('mensagens.salvoComSucesso');
this.notificationService.sucesso(mensagem);
```

### Exemplo Real — Backend C# (`FluentValidation` / Handlers)

```csharp
RuleFor(x => x.Codigo)
    .NotEmpty()
    .WithMessage(_localizer["Validacao.CampoObrigatorio"]);
```

### Validação Automatizada de Traduções

```bash
npm --prefix WEB run i18n:validate
```

O script `WEB/tools/localization/validate-resources.js` detecta chaves ausentes entre os 4 idiomas e inconsistências nos arquivos de recurso.

## 2. Acessibilidade (a11y) no ZELLA WEB e no ZELLA Docs

A auditoria de acessibilidade é guiada por `.agents/skills/validar-acessibilidade-a11y/SKILL.md` e reforçada em tempo de lint por `angular-eslint` (`templateAccessibility`).

### Pilares Obrigatórios

1. **Semântica HTML:** usar `<button>` para ações e `<a [routerLink]>` para navegação (evitar `<div (click)>` sem suporte a teclado).
2. **Nomes acessíveis traduzidos:** botões apenas com ícone exigem `[attr.aria-label]` traduzido via Transloco; ícones decorativos usam `aria-hidden="true"`.
3. **Teclado e Foco:** toda tela, modal e menu deve ser navegável via `Tab`/`Shift+Tab`, `Enter`, `Space` e `Escape`, com foco visível (`:focus-visible`).
4. **Recursos de acessibilidade já presentes no `WEB/src/styles/`:**
   - Modo **Alto Contraste** (`_high-contrast.scss`, ativado via `html[class*='hc-']` sobrescrevendo tokens `--p-*` do PrimeNG).
   - Escala dinâmica de fonte via variável CSS `--text-scale`.
   - Respeito a `prefers-reduced-motion` e integração com **VLibras**.
   - Classes utilitárias `.sr-only` / `.p-sr-only` para leitores de tela.
