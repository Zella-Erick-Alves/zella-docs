---
id: devops-ambientes-web-e-api
title: Ambientes e Configurações (WEB, API e Precedência)
section: devops
order: 3
summary: Inventário completo das 24 chaves de environment do WEB, 104 chaves de appsettings da API, 15 classes Options, ordem de precedência, build-time vs runtime e riscos de segurança.
tags:
  - environments
  - appsettings
  - options
  - configuracao
  - seguranca
status: verified
audience: internal
lastReviewed: 2026-12-01
sourceCommit: 8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2
sources:
  - path: WEB/src/environments/environment.common.ts
    symbol: environmentCommon
    note: Base comum das 24 chaves de configuração do frontend Angular
  - path: WEB/angular.json
    symbol: fileReplacements
    note: Mapeamento de builds development, debug, stg, production, prod e performanceLocal
  - path: API/SmartZ.API/appsettings.json
    symbol: appsettings
    note: Configuração base da SmartZ.API
  - path: API/SmartZ.API/Program.cs
    symbol: WebApplication.CreateBuilder
    note: Ordem de precedência e override em memória do sink MSSqlServer do Serilog
related:
  - devops-appsettings-ci-validacoes
  - arquitetura-configuracoes-ambientes
  - integracoes-catalogo-externo
---

## Visão geral

As configurações do **ZELLA** estão distribuídas entre arquivos de build do Angular (`WEB/src/environments/*`), arquivos `appsettings*.json` e variáveis de ambiente do ASP.NET Core (`API/SmartZ.API`), além de configurações operacionais dinâmicas persistidas em banco de dados (como `FuncionalidadesEstabelecimento` e `CentralIntegracoes`).

> [!IMPORTANT]
> Para filtrar e inspecionar todas as **24 chaves WEB**, **104 chaves API** e **15 classes Options** sem exposição de segredos, utilize o catálogo interativo em `/configuracoes/catalogo`.

## Frontend WEB — `src/environments/` e `fileReplacements`

O frontend utiliza um modelo de composição em **build-time**: `environment.common.ts` define todas as 24 propriedades padrão e cada arquivo de ambiente (`environment.ts`, `environment.debug.ts`, `environment.stg.ts`, `environment.prod.ts`) sobrescreve apenas um subconjunto via spread (`{ ...environmentCommon, ...override }`).

### Configurações de build em `WEB/angular.json`

| Configuração | Arquivo substituto (`fileReplacements`) | `optimization` | `sourceMap` |
| --- | --- | --- | --- |
| `development` | `environment.ts` → `environment.debug.ts` | `false` | `true` |
| `debug` | `environment.ts` → `environment.debug.ts` | `false` | `true` |
| `stg` | `environment.ts` → `environment.stg.ts` | `true` | `false` |
| `production` | `environment.ts` → `environment.prod.ts` | `true` | `false` |
| `prod` | `environment.ts` → `environment.prod.ts` | `true` | `false` |
| `performanceLocal` | Sem substituição (usa `environment.ts`) | `true` | `false` |

### Build-time vs Runtime no WEB

- **Build-time (embutido no bundle JS):** `urlAPI`, `iaZeca`, `urlBalanca`, `environmentName`, `modoAutenticacao`, `entra`, `production`, `esriApiKey`, `chaveTDES`, `ivTDES`, `logoCliente` e os 12 caminhos relativos `/api/v1/*`. Qualquer valor aqui **é acessível ao navegador do usuário final** e nunca deve ser tratado como segredo.
- **Runtime (CSS / Inicialização):** `paletaCores` lê CSS custom properties (`--cor-*`) via `getComputedStyle(document.documentElement)` no carregamento; já sessão (`Autenticacao/me`), menu (`UsuarioService.getMenu()`) e imagens (`ImagensSistemaService.getImages()`) são carregados dinamicamente via `provideAppInitializer(initializer)`.

### Achados críticos verificados no WEB

1. **Flag `production` não sobrescrita em `environment.prod.ts`:** `environment.common.ts` define `production: false` e `environment.prod.ts` sobrescreve apenas `environmentName`, `urlAPI` e `iaZeca`. Consequentemente, `environment.production` permanece `false` mesmo em builds de produção (embora o Angular use `!isDevMode()` no `app.config.ts`).
2. **Chaves sensíveis embutidas no bundle:** `esriApiKey`, `chaveTDES` e `ivTDES` residem em `environment.common.ts` e são compiladas para o cliente. `chaveTDES`/`ivTDES` devem ser tratadas como legado de risco conhecido e jamais reutilizadas para proteção criptográfica forte.

## Backend API — `appsettings*.json` e Precedência

A `SmartZ.API` utiliza `WebApplication.CreateBuilder(args)` combinado com `builder.AddServiceDefaults()` (Aspire) e um override explícito em memória no `Program.cs`.

```mermaid
flowchart TD
  A["1. appsettings.json (base)"] --> B["2. appsettings.{Environment}.json"]
  B --> C["3. User Secrets (apenas Development)"]
  C --> D["4. Variáveis de Ambiente (__)"]
  D --> E["5. Argumentos CLI (args)"]
  E --> F["6. InMemoryCollection (Program.cs: Serilog MSSqlServer)"]
```

### Principais grupos de configuração da API (104 chaves catalogadas)

| Categoria | Seções / Chaves principais | Observações |
| --- | --- | --- |
| Banco de Dados | `ConnectionStrings:DefaultConnection`, `TipoBanco`, `DefaultSchema` | Padrão `sqlserver`; `OracleConnection` e `OracleDocker` aparecem apenas em `Development`. |
| Autenticação e JWT | `AuthenticationSettings:*`, `SenhaExpiracao:UrlPublica` | Chave de assinatura, expiração, emissor e audiência (nunca versionar segredos reais em produção). |
| CORS e SignalR | `Cors:AllowedOrigins`, `SignalRCorsUrl`, `AllowedHosts` | Origens permitidas por ambiente para REST e hubs SignalR. |
| Observabilidade | `Logging:*`, `Serilog:*`, `Aspire:CaptureHttpBodies`, `LogsSmartz:*` | Sink SQL resolvido dinamicamente via `GetConnectionString` no `Program.cs`. |
| Hangfire e Importações | `Importacoes:Hangfire:*`, `Importacoes:Usuarios:*` | Dashboard `/hangfire-importacoes` habilitado condicionalmente por `ImportacoesHangfireConfig`. |
| Integrações Externas | `Integracao:BemBrasil`, `Integracao:saomartinho`, `IntegraSAP`, `Blip`, `Checklist`, `ExtApi`, `DataValid`, `ZIO`, `Zeca`, `DocumentOcr` | `DocumentOcr` está presente em `appsettings.Staging.json`, ausente em `Development` e `Production`. |
| Criptografia | `CriptografiaDocumento:*`, `Criptografia:ChaveAES`, `TDES:*` | Proteção de documentos e chaves legadas (consultar [Criptografia e Runbooks](/docs/devops-criptografia-runbooks)). |

### Options Pattern e Validação

Foram identificadas **15 classes de Options/Settings** na solução `API/` (incluindo `AuthenticationSettings`, `DocumentOcrOptions`, `NodeRedFaturamentoSapOptions`, `IntegracaoRumoOptions`, `MensageriaRetencaoOptions`, `SmtpServerSettings` e `MensageriaRoteamentoOptions`).

- **Validação confirmada:** `MensageriaRetencaoOptions` possui validação explícita de limites via `.Validate(...)` em `BackgroundServicesExtensions.cs`.
- **Lacuna identificada:** a maioria das demais classes `*Options` realiza apenas `.Bind(...)` sem `ValidateDataAnnotations().ValidateOnStart()`, fazendo com que ausências de configuração sejam detectadas apenas em runtime ao acionar a integração correspondente.

## Matriz comparativa WEB × API por ambiente

| Ambiente | Configuração WEB | Configuração API | Banco | Observações |
| --- | --- | --- | --- | --- |
| Development / Debug | `debug` (`environment.debug.ts`) | `appsettings.Development.json` | SQL Server local (ou Oracle) | `modoAutenticacao = 1`, `sourceMap = true`, Aspire HTTP body capture |
| Staging (`stg`) | `stg` (`environment.stg.ts`) | `appsettings.Staging.json` | SQL Server Staging | `modoAutenticacao = 3`, `DocumentOcr` configurado em Staging |
| Production (`prod`) | `production` / `prod` (`environment.prod.ts`) | `appsettings.Production.json` + Env Vars | SQL Server Produção | `modoAutenticacao = 3`, rate limiting ativo, variáveis injetadas por ambiente |

## Próximos passos recomendados

- Explore todas as chaves e divergências no [Catálogo de Configurações](/configuracoes/catalogo).
- Verifique como as integrações externas consomem essas chaves em [Catálogo de Integrações Externas](/docs/integracoes-catalogo-externo).
