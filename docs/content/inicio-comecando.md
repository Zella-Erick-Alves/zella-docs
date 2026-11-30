---
id: inicio-comecando
title: Começando no Projeto ZELLA
section: inicio
order: 2
summary: Pré-requisitos de ambiente, estrutura dos repositórios e comandos verificados para executar e testar API e WEB localmente.
tags:
  - setup
  - onboarding
  - dotnet
  - angular
  - aspire
status: verified
audience: internal
sources:
  - path: API/global.json
    note: Versão fixada do SDK .NET 10.0.100
  - path: API/README.md
    note: Comandos de build e execução de testes backend
  - path: WEB/README.md
    note: Comandos de setup, build e testes frontend
  - path: API/SmartZ.AppHost/Program.cs
    note: Orquestração local .NET Aspire para smartz-api e smartz-frontend
related:
  - arquitetura-visao-geral
  - qualidade-estrategia-testes
---

## Organização dos Diretórios

O repositório `ZELLA` organiza backend, frontend, documentação e governança em um monorepo com frontends e API isolados por pasta raiz:

```text
ZELLA/
  API/               # Solution SmartZ.sln (.NET 10, 15 projetos)
  WEB/               # Frontend Angular 21 (smartz-web) + WEB/tools/
  docs/              # Arquitetura, ADRs, SDD, especificações, operações e relatórios
  .agents/           # Regras normativas (v2.1.0) e 5 skills especializadas
  .github/workflows/ # Workflows de deploy IIS (PRD/QAS) e validação PR ZECA
  AGENTS.md          # Ponto de entrada operacional
```

## Pré-requisitos Verificados

| Ferramenta | Versão / Requisito | Evidência |
|---|---|---|
| **.NET SDK** | `10.0.100` (`rollForward: latestFeature`) | `API/global.json` |
| **Node.js** | `20` (deploy IIS) / `22` (PR ZECA) | `.github/workflows/*.yml`, `WEB/README.md` |
| **Docker** | Necessário para Testcontainers (Integration e Migration tests) e `docker-compose*.yml` locais | `API/README.md`, `API/docker-compose-smartz-sql.yml` |
| **SQL Server** | SQL Server 2019/2022 local ou via Docker | `API/docker-compose-db.yml`, `API/docker-compose-smartz-sql.yml` |

## Comandos Principais — Backend (`API/`)

```powershell
# Restaurar e compilar a solution
dotnet restore API/SmartZ.sln
dotnet build API/SmartZ.sln

# Executar via .NET Aspire AppHost (sobe smartz-api + smartz-frontend na porta 4200)
dotnet run --project API/SmartZ.AppHost/SmartZ.AppHost.csproj

# Executar suítes de testes backend via script oficial
API/Scripts/Test-SmartZ.ps1 -Project Unit
API/Scripts/Test-SmartZ.ps1 -Project Architecture
API/Scripts/Test-SmartZ.ps1 -Project Integration
API/Scripts/Test-SmartZ.ps1 -Project Migration
```

> **Atenção:** As suítes `Integration` e `Migration` utilizam `Testcontainers.MsSql` e exigem daemon Docker ativo. Não execute migrations em bases compartilhadas sem autorização operacional.

## Comandos Principais — Frontend (`WEB/`)

```bash
# Instalação de dependências (conforme WEB/README.md e pipelines)
npm --prefix WEB ci --legacy-peer-deps

# Servidor de desenvolvimento (http://localhost:4200)
npm --prefix WEB start

# Validações de qualidade, arquitetura, i18n e SDD
npm --prefix WEB run lint
npm --prefix WEB test
npm --prefix WEB run architecture:types
npm --prefix WEB run i18n:validate
npm --prefix WEB run sdd:validate -- validate --all
```

## Ambientes e Configurações

As configurações da API ficam em `API/SmartZ.API/appsettings*.json` (`Development`, `Staging`, `Production`) e controlam seções como `TipoBanco` (`sqlserver` ou `oracle`), `Importacoes` (Hangfire desabilitado por padrão), `Zeca`, `DocumentOcr`, `Autoatendimento`, `Cors` e `Integracao`. Nunca copie segredos ou connection strings reais para documentação ou commits.
