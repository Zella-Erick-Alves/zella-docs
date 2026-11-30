---
id: frontend-features-catalogo
title: Features e Fluxos do WEB
section: frontend
order: 2
summary: Inventário das 11 features em WEB/src/app/features com rotas, subfeatures, guards, contagens de artefatos e diagramas de fluxos comprovados.
tags:
  - features
  - rotas
  - guards
  - autenticacao
  - signalr
status: verified
audience: internal
sources:
  - path: WEB/src/app/app.routes.ts
    note: Mapeamento das 10 rotas lazy-loaded no shell autenticado + autenticação e autoatendimento
  - path: WEB/src/app/core/guards/default.guard.ts
    note: Validação de sessão, redefinição obrigatória de senha e claims/menu
  - path: WEB/src/app/features/
    note: 11 diretórios de features e 431 arquivos *.spec.ts
related:
  - frontend-arquitetura-angular
  - seguranca-autenticacao-autorizacao
---

## Inventário das 11 Features (`WEB/src/app/features/`)

Todas as 11 features possuem testes unitários Vitest (431 specs em `features/` de um total de 506 specs no `WEB`).

| Feature | Rota Base | Subfeatures Principais | Comp / Svc / Specs | Guards & Claims |
|---|---|---|---|---|
| `autenticacao` | `/autenticacao` | `login`, `redefinir-senha`, `esqueci-minha-senha`, `configurar-mfa` | 4 / 7 / 9 | Rotas públicas + `DefaultGuard` em `configurar-mfa` |
| `balanca` | `/balanca` *(preload)* | `ordem-pesagem`, `abrir-ordem-pesagem`, `ordem-pesagem-ferroviaria` | 14 / 8 / 19 | `DefaultGuard`, `OrdemPesagem:Consultar` |
| `checklist` | `/checklist` | `parametros`, `filial` | 3 / 0 / 3 | `DefaultGuard` |
| `configuracao` | `/configuracao` | `central-integracoes`, `escalation`, `iot`, `mensageria`, `mensageria-central`, `modelo-agendamento`, `monitoramento`, `seguranca/logs`, `seguranca/usuarios`, `tabelas-auxiliares`, `importacoes/central` | 74 / 48 / 83 (+1 Cy) | `DefaultGuard`, `ImportacoesAcessoGuard`, `monitoramentoCentralGuard`, claims de admin/config |
| `documentos` | `/documentos` | `central-documentos`, `conformidade-documental`, `seletor-documento-anexo`, `tipo-documento` | 5 / 1 / 9 | `DefaultGuard`, `DocumentoAnexo:Consultar`, `TipoDocumento:Consultar` |
| `frota` | `/transporte` | `classificacao-frota`, `frota-equipamentos`, `ferroviaria` (`proprietario`, `vagao`, `conjuntos-ferroviarios`), `motorista`, `veiculo` | 34 / 18 / 50 | `DefaultGuard`, claims `*:Consultar` por entidade |
| `gestao` | `/dashboard` *(preload)* | `planejamento` (`kanban`, `calendario-agendamentos`, `gestao-filas`), `gestao` (`dashboard-geral`, `cockpit`, `dashboard-esg`, `digital-twin`), `monitores` (5 monitores) | 72 / 18 / 82 | `DefaultGuard`, `MenuDashboardGuard`, `Janela/Kanban/Local/Autonomo:Consultar` |
| `logistica` | `/logistica` | `entidades`, `materiais`, `planejamento` (`janela`, `grade-operacao`, `agendamento`, `cotas`, `redistribuicao`, `timeline`), `workflow`, `contratos` | 68 / 37 / 113 | `DefaultGuard`, `MotivoOcorrenciaResolver`, claims por entidade |
| `organizacao` | `/organizacao` | `grupo`, `empresa`, `estabelecimento`, `local`, `perfil-local` | 10 / 8 / 24 | `DefaultGuard`, `Empresa/Estabelecimento/Local/PerfilLocal:Consultar` |
| `processos` | `/processos` | `etanol` (11 subfeatures), `graos`, `bagaco`, `acucar`, `levedura`, `transbordo` (7 subfeatures), `dados-auxiliares` | 54 / 35 / 25 | `DefaultGuard` e claims nas rotas filhas |
| `relatorios` | `/relatorios` | `agendamentos`, `cadencias`, `ordens-pesagem`, `checklist`, `checklist-vagao`, `dinamicos`, `carregamento`, `situacao-vagoes`, `estoque-transbordo` | 14 / 4 / 14 | `DefaultGuard` nas 10 rotas |

## Fluxo de Inicialização, Autenticação e Refresh de Token

```mermaid Fluxo de Auth e Refresh 401 no ZELLA WEB
sequenceDiagram
  participant App as App Initializer / Router
  participant Guard as DefaultGuard / BaseGuard
  participant Int as errorInterceptor
  participant Auth as AutenticacaoService
  participant API as SmartZ.API

  App->>API: GET /api/v1/Autenticacao/me (cookie smartz.token)
  alt Sessão válida
    API-->>App: 200 Usuário + Claims + Estabelecimentos
    App->>App: Hidrata SessionService e Menu + conecta SignalR
  else Não autenticado
    App->>App: Redireciona para /autenticacao/login
  end

  Note over Guard: Ao navegar para rota protegida
  Guard->>Guard: Checa usuarioAtual, precisaRedefinirSenha e claims/menu

  Note over Int: Durante requisição autenticada com resposta 401
  API-->>Int: 401 Unauthorized
  Int->>Auth: atualizarToken() (fila única para evitar tempestade de refresh)
  alt Refresh bem-sucedido
    Auth-->>Int: Novo cookie emitido
    Int->>API: Reexecuta requisição original
  else Falha no refresh
    Int->>App: Limpa sessão e redireciona para /autenticacao/login
  end
```

## Propostas Frontend Não Implementadas como Padrão Global

O documento `docs/architecture/proposals/frontend-dinamica.md` propõe unificar telas de Kanban e Ordem de Pesagem com `CampoTelaConfig` + `capabilities` vindas do servidor. Trata-se de **proposta não confirmada** e não deve ser assumida como comportamento vigente em todo o frontend.
