---
id: devops-cicd-infraestrutura
title: DevOps, CI/CD e Infraestrutura
section: devops
order: 1
summary: Inventário dos 6 workflows GitHub Actions, deploy IIS via runner CI-ZELLA-GERAL, ausência de CI geral de testes e distinção entre Docker versionado e IIS implantado.
tags:
  - devops
  - ci-cd
  - github-actions
  - iis
  - docker
  - infraestrutura
status: partial
audience: internal
sources:
  - path: .github/workflows/pipeline-prd-api.yml
    note: Deploy API PRD em IIS (runner CI-ZELLA-GERAL)
  - path: .github/workflows/pipeline-stg-api.yml
    note: Deploy API QAS em IIS (runner CI-ZELLA-GERAL)
  - path: .github/workflows/pipeline-prd-web.yml
    note: Deploy WEB PRD em IIS (runner CI-ZELLA-GERAL)
  - path: .github/workflows/pipeline-stg-web.yml
    note: Deploy WEB QAS encadeado após API QAS + validação iframe ZECA
  - path: .github/workflows/validate-zeca-integration.yml
    note: Único workflow de PR (filtro ZECA + build Angular stg/prod)
  - path: docs/operations/deploy-importacoes-iis-sql.md
    note: Runbook operacional Hangfire + IIS + SQL Server
related:
  - qualidade-estrategia-testes
  - seguranca-autenticacao-autorizacao
---

## Panorama Real: CD Ativo vs. CI Geral Ausente

- **CD (Deploy contínuo) EXISTE:** 4 pipelines ativos publicam API e WEB em **Windows IIS** (ambientes PRD e QAS/STG) usando o self-hosted runner `CI-ZELLA-GERAL`, com backup `.zip` local e rollback automático em falha nos pipelines de API.
- **CI geral de testes está AUSENTE:** nenhum workflow executa a suíte completa de testes .NET (`Unit`, `Architecture`, `Integration`, `Migration`) nem `npm test` / `npm run lint` do WEB. Conforme `API/README.md`, um antigo `dotnet-ci.yml` foi removido no commit `da7a2a829`. Apenas `validate-zeca-integration.yml` roda em Pull Requests, com escopo restrito a ZECA.

## Fluxo dos Pipelines de Deploy (QAS/STG e PRD)

```mermaid Fluxo Real de Deploy IIS (GitHub Actions)
flowchart LR
  Push["Push em stg ou prd / workflow_dispatch"] --> Notify["notify-start (ubuntu-latest -> Teams)"]
  Notify --> BuildApi["deploy-api (CI-ZELLA-GERAL): dotnet publish net10.0"]
  BuildApi --> Backup["Stop AppPool + Backup .zip + robocopy /MIR"]
  Backup --> Crypto["Gerenciar-CriptografiaDocumentos.ps1"]
  Crypto --> StartApi["Start AppPool + HealthCheck /api/v1/HealthCheck (warning-only)"]
  StartApi -->|"Em falha"| Rollback["Rollback automático do backup .zip"]
  StartApi -->|"QAS: workflow_run success"| GateZeca["Valida iframe ZECA ($API_URL/zeca/chat/ + CSP)"]
  GateZeca --> BuildWeb["deploy-web (CI-ZELLA-GERAL): npm ci + ng build + robocopy"]
```

## Inventário dos 6 Workflows (`.github/workflows/`)

| Workflow | Trigger | Runner / Ambiente | Testes Executados | Segredos / Vars (Apenas Nomes) |
|---|---|---|---|---|
| `pipeline-prd-api.yml` | `push` (`prd`), `workflow_dispatch` | `CI-ZELLA-GERAL` / `prd-api` | Nenhum | Secrets: `ZECA_CONTEXT_SECRET`, `AUTOATENDIMENTO_BLIP_CHAVE_INTEGRACAO`, `SMARTZ_DOCUMENTOS_PFX_SENHA`; Vars: `AUTOATENDIMENTO_URL_PUBLICA`, `AUTOATENDIMENTO_BLIP_USUARIO_EMISSOR_ID` |
| `pipeline-stg-api.yml` | `push` (`stg`) | `CI-ZELLA-GERAL` / `stg-api` | Nenhum | Mesmos secrets/vars do PRD API |
| `pipeline-prd-web.yml` | `push` (`prd`), `workflow_dispatch` | `CI-ZELLA-GERAL` / `prd-web` | Nenhum | Nenhum (`secrets.*` não referenciado) |
| `pipeline-stg-web.yml` | `workflow_run` (`Deploy API QAS` success), `workflow_dispatch` | `CI-ZELLA-GERAL` / `stg-web` | Validação HTTP/CSP do iframe ZECA | Nenhum |
| `template-deploy-api.yml` | `workflow_call` *(não invocado atualmente)* | Parametrizado | Nenhum | `ZECA_CONTEXT_SECRET`, `SMARTZ_DOCUMENTOS_PFX_SENHA` |
| `validate-zeca-integration.yml` | `pull_request` (`stg`, `prd`) | `ubuntu-latest` | Filtro `ZecaProxyTests\|ZecaAccessTicket` + `ng build` (`stg` e `prod`) | Nenhum |

## Infraestrutura: Implantada vs. Somente Versionada

| Recurso | Classificação | Evidência |
|---|---|---|
| **Windows IIS** (`ZELLAPI`, `ZELLA`, `ZELLAQAAPI`, `ZELLAQAWEB`) | **Implantação comprovada** | Pipelines ativos em `.github/workflows/` + `API/deploy/criptografia/` |
| **SQL Server** (PRD/QAS) | **Implantação comprovada** | Provider padrão (`TipoBanco = sqlserver`), runbooks em `docs/operations/` |
| **Docker / Nginx** (`API/Dockerfile`, `API/docker-compose*.yml`, `WEB/Dockerfile`, `WEB/nginx.conf`) | **Somente versionado / dev local** | Nenhum workflow constrói ou publica containers |
| **.NET Aspire (`SmartZ.AppHost`)** | **Dev local** | Orquestra `smartz-api` + `smartz-frontend` localmente |
| **Hangfire Importações** | **Desabilitado por padrão** | Requer `Importacoes:Hangfire:Habilitado=true` + atenção a reciclagem de AppPool IIS (`docs/operations/deploy-importacoes-iis-sql.md`) |

## Seções de Configuração (`appsettings*.json` — Apenas Nomes de Chaves)

As seções principais de `API/SmartZ.API/appsettings*.json` incluem: `Logging`, `Serilog`, `AllowedHosts`, `Cors`, `DefaultSchema`, `TipoBanco`, `ConnectionStrings`, `AuthenticationSettings`, `CriptografiaDocumento`, `Criptografia`, `TDES`, `SenhaExpiracao`, `Zeca`, `DocumentOcr`, `Autoatendimento`, `Importacoes`, `IntegraSAP`, `HashIntegracao`, `UrlControladorBalanca`, `SMTP`, `EmailSettings`, `DataValid`, `ZIO`, `Blip`, `Checklist`, `SignalRCorsUrl`, `LogsSmartz`, `ExtApi` e `Integracao`. Nenhum valor sensível é replicado neste portal.
