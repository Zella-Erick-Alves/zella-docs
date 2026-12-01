---
id: engenharia-padroes-estilo-commits
title: Padrões de Projeto, Estilização e Padrão de Commits
section: engenharia
order: 4
summary: Padrões de projeto realmente implementados no ZELLA (com exemplos de código), arquitetura de estilização SCSS/PrimeNG e convenção obrigatória de commits (commitlint SMZ/ZIA).
tags:
  - padroes-projeto
  - design-system
  - scss
  - commits
  - clean-code
status: verified
audience: internal
sources:
  - path: WEB/.commitlintrc.cjs
    note: Regra real de commitlint exigindo prefixo SMZ-NNN ou ZIA-NNN
  - path: WEB/.husky/commit-msg
    note: Hook Git que executa commitlint sobre a mensagem do commit
  - path: WEB/src/styles.scss
    note: Entrypoint de estilos PrimeNG 21, PrimeFlex 4, dark-theme e high-contrast
  - path: WEB/src/styles/core/_variables.scss
    note: Tokens de cores e variáveis SCSS do ZELLA WEB
  - path: .agents/rules/workspace-rules.md
    note: Regras de Clean Code (sem comentários em código de produção/teste, sem tipos locais em comp/svc)
related:
  - frontend-i18n-acessibilidade
  - backend-cqrs-conceito-e-pratica
  - engenharia-governanca-sdd-agents
---

## 1. Padrões de Projeto Reais no ZELLA

| Padrão | Onde está Implementado | Exemplo Real no Código |
|---|---|---|
| **CQRS + Mediator** | `SmartZ.Mediator` + `SmartZ.Application` | `AssociarEmLoteCommand` / `AssociarEmLoteCommandHandler` despachado via `IMediator.Send(...)` |
| **Chain of Responsibility (Pipeline)** | `SmartZ.Application/Common/Behaviors/` e `WEB/src/app/core/interceptors/` | `TracingBehavior -> LoggingBehavior -> ValidationBehavior -> TransactionBehavior` (API); 5 HTTP Interceptors encadeados (WEB) |
| **Transactional Outbox** | `SmartZ.Data` + `BackgroundServicesExtensions.cs` | `OutboxMensagem` + `OutboxMensageriaWorker`; `DispararEventoOutbox` + `EnvioRumoOutboxWorker`; `SolicitacaoFaturamentoSap` |
| **Strategy** | `SmartZ.API` / `SmartZ.Data` Mensageria e Respostas HTTP | `MessageDispatcher` (`EmailMessageSender`, `WhatsAppMessageSender`, `InAppMessageSender`); `ResponseHandlerProvider` (`DefaultResponseHandler`, `BemBrasilResponseHandler`) |
| **Factory** | `SmartZ.Data/HttpRequests/` e Integrações | `ExternalHttpServiceFactory`, `RumoPayloadFactory` |
| **Interceptor / Filter** | `SmartZ.Data/Interceptors/` e `SmartZ.API/Extensions/Claims/` | `AuditLogInterceptor` (`SaveChangesInterceptor`), `ClaimsEndpointFilterExtensions` (`IEndpointFilter`), `PerfilIaEndpointFilter` |
| **Template Method (Base Classes)** | `WEB/src/app/shared/` e `SmartZ.API/Endpoints/` | `BaseFormComponent`, `ListarBaseComponent`, `EndpointBase` (`EndpointEnvelope<T>`) |

> **Atenção:** `IUnitOfWork` **não** é utilizado (`ADR-ARQ-2026-11-UOW-01`), e `MediatR` é proibido. A proposta `backend-strategy.md` (Strategy por fluxo) ainda é uma **proposta não confirmada**.

### Exemplo Prático — Minimal API + CQRS + Claim Filter (Padrão ZELLA)

```csharp
var group = app.MapGroup("/api/v1/AssociacaoTagTanque")
    .RequireAuthorization();

group.MapPost("/associar-em-lote", async (
    AssociarEmLoteCommand command,
    IMediator mediator,
    CancellationToken ct) =>
{
    var resultado = await mediator.Send(command, ct);
    return EndpointBase.Resultado(resultado);
})
.RequireClaimPermission("OrdemPesagem", "Atualizar");
```

### Exemplo Prático — Model Separado + Component Standalone (Padrão Angular)

```typescript
// models/exemplo-item.model.ts
export interface ExemploItem {
  id: string;
  codigo: string;
  ativo: boolean;
}
```

```typescript
// listar/listar.component.ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ExemploItem } from '../models/exemplo-item.model';

@Component({
  selector: 'app-exemplo-listar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './listar.component.html',
  styleUrl: './listar.component.scss',
})
export class ExemploListarComponent {
  readonly itens = signal<ExemploItem[]>([]);
}
```

## 2. Estilização e Design System (`WEB/src/styles/`)

- **Biblioteca UI:** PrimeNG `^21.0.0` configurado em `app.config.ts` com `SmartzPreset` (derivado do preset `Aura`, paleta primária laranja, `darkModeSelector: '.dark'`, `ripple: true`) + **PrimeFlex 4** + **PrimeIcons 7**.
- **Estrutura SCSS:**
  - `styles/core/_variables.scss`: tokens CSS (`--cor-principal`, `--cor-azulmedio`, `--cor-laranja`, `--gutter`) e variáveis dark (`$dark-bg-color`, `$dark-surface-color`, `$dark-border-color`).
  - `styles/themes/_dark-theme.scss` e `_high-contrast.scss`: sobrescritas isoladas por tema.
  - `styles/layout/`: 7 modos de sidebar, 13 temas de menu (`_menu_zella.scss`) e 20 temas de topbar (`_topbar_zella.scss`).
- **Boa prática:** utilize sempre tokens CSS/SCSS e classes utilitárias sem criar overrides globais para telas individuais.

## 3. Padrão de Commits e Hooks (`WEB/.commitlintrc.cjs`)

O repositório `ZELLA` utiliza **Husky** e **`@commitlint/cli`** para validar a mensagem no hook Git `WEB/.husky/commit-msg`. O hook chama `commitlint --edit` para analisar a mensagem do commit; se o cabeçalho não corresponder à regra, o commit é rejeitado.

A regra `header-match-team-pattern`, configurada em `WEB/.commitlintrc.cjs`, exige este formato:

```text
^(?:SMZ|ZIA)-\d+: .+$
```

Use o identificador da tarefa (`SMZ` ou `ZIA`), seguido de hífen e um ou mais dígitos, dois-pontos, um espaço e uma descrição não vazia. O padrão não exige um tipo Conventional Commit como `feat` ou `fix`.

| Exemplo | Situação |
|---|---|
| `SMZ-1420: Corrige validação de tolerância na ordem de pesagem` | **Válido** |
| `ZIA-318: Ajusta bridge postMessage do iframe ZECA` | **Válido** |
| `feat: adiciona tela de agendamento` | **Rejeitado pelo commitlint** (ausência do código `SMZ-` ou `ZIA-`) |
| `SMZ-1420 Corrige validação` | **Rejeitado pelo commitlint** (faltam os dois-pontos e o espaço exigidos) |
| `ZIA-318:` sem descrição após o espaço obrigatório | **Rejeitado pelo commitlint** (descrição vazia) |

## 4. Fluxo Básico de Trabalho com Git

Comece atualizando `stg` e crie uma branch de trabalho a partir dela. Use o código da tarefa no nome da branch para facilitar a identificação:

```bash
git switch stg
git pull origin stg
git switch -c feature/SMZ-1420-ajusta-tolerancia
```

Implemente e salve suas alterações. Antes de incorporar atualizações recentes de `stg`, guarde o trabalho local, atualize a branch atual com `stg` e reaplique as alterações guardadas:

```bash
git stash
git pull origin stg
git stash pop
```

Se houver conflitos após o `pull` ou o `stash pop`, resolva-os nos arquivos afetados e confira o resultado. Arquivos novos ainda não rastreados não entram no `git stash` padrão; para incluí-los, use `git stash -u`.

Depois de revisar os arquivos alterados, prepare todos eles para o commit, registre o conjunto em um commit com a mensagem no formato exigido e publique a branch de trabalho no remoto:

```bash
git add .
git commit -m "SMZ-1420: Ajusta tolerância da ordem de pesagem"
git push -u origin feature/SMZ-1420-ajusta-tolerancia
```

`git add .` prepara as alterações do diretório atual para inclusão no commit; `git commit` registra esse conjunto no histórico local, e o hook valida a mensagem. `git push` envia a branch e seus commits para `origin`, onde ela pode ser revisada. Confira com `git status` se todos os arquivos esperados foram incluídos antes de finalizar.

Como o trabalho foi criado em uma branch própria, publique essa branch para revisão. `git push origin stg` envia a branch local chamada `stg`; use esse comando somente quando a intenção e o fluxo da equipe forem publicar diretamente nela.

### Regras Adicionais de Clean Code (`.agents/rules/workspace-rules.md`)

- **Sem comentários no código de produção ou teste** no `ZELLA` (ao editar arquivos, remover comentários inline, XML, HTML e SCSS pré-existentes).
- **Sem sufixos ad-hoc** como `Novo`, `Old`, `v2` ou `DTO` em classes novas.
- **Imports C#:** um `using` por linha no topo do arquivo, sem namespaces inline e sem aliases de tipo para contornar conflitos.
