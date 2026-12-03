# AUTH-DOC-01 — Inventário de Autorização no WEB

- **Arquivos de rotas analisados:** 136
- **Rotas mapeadas:** 428 (271 com claims diretas, 0 herdadas)
- **Usos condicionais na UI (botões, formulários, campos, flags):** 402
- **Itens de menu mapeados:** 133 (filtrados via `GET /api/v1/Usuario/ObterMenu`)
- **Diretivas customizadas de autorização:** 0

## Guards Identificados

- `DefaultGuard` (`WEB/src/app/core/guards/default.guard.ts`)
- `BaseGuard` (`WEB/src/app/core/guards/base.guard.ts`)
- `monitoramentoCentralGuard` (`WEB/src/app/features/configuracao/monitoramento/guards/monitoramento-central.guard.ts`)
- `ImportacoesAcessoGuard` (`WEB/src/app/features/documentos/guards/importacoes-acesso.guard.ts`)
- `MenuDashboardGuard` (`WEB/src/app/features/gestao/dashboard-geral/guards/dashboard-menu.guard.ts`)
