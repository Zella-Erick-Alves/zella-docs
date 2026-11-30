---
id: devops-appsettings-ci-validacoes
title: Guia de appsettings, CI/CD e Validações
section: devops
order: 2
summary: Explicação detalhada de todas as seções de appsettings*.json da SmartZ.API (sem segredos), validações de startup, arquitetura de CI/CD e validações automatizadas.
tags:
  - appsettings
  - configuracoes
  - ci-cd
  - validacoes
  - devops
status: verified
audience: internal
sources:
  - path: API/SmartZ.API/appsettings.json
    note: Seções base da API (sem exposição de segredos)
  - path: API/SmartZ.API/Configuration/DependencyInjectionConfig.cs
    note: Validações de opções no startup (CriptografiaDocumentoOptions, AutoatendimentoSettings)
  - path: API/SmartZ.API/Configuration/ImportacoesHangfireConfig.cs
    note: Validação de ImportacoesHangfireOptions no startup
  - path: .github/workflows/validate-zeca-integration.yml
    note: Único workflow de validação em Pull Request no ZELLA
related:
  - devops-cicd-infraestrutura
  - arquitetura-configuracoes-ambientes
  - qualidade-estrategia-testes
---

## 1. Mapa Completo das Seções de `appsettings*.json` (`API/SmartZ.API/`)

Os arquivos `appsettings.json`, `appsettings.Development.json`, `appsettings.Staging.json` e `appsettings.Production.json` controlam o comportamento da `SmartZ.API` por ambiente. Nos pipelines IIS (`pipeline-prd-api.yml` e `pipeline-stg-api.yml`), o arquivo do ambiente substitui `appsettings.json` e recebe injeção de variáveis/segredos de deploy.

| Grupo | Seções (`appsettings*.json`) | O que Configuram (Sem Expor Valores Sensíveis) |
|---|---|---|
| **Banco & Persistência** | `TipoBanco`, `DefaultSchema`, `ConnectionStrings` | Seleciona provider (`sqlserver` padrão ou `oracle`), schema padrão (`SMARTZ`) e connection strings (`DefaultConnection` / `OracleConnection`) |
| **Autenticação & Criptografia** | `AuthenticationSettings`, `Entra`, `SenhaExpiracao`, `CriptografiaDocumento`, `Criptografia`, `TDES`, `HashIntegracao` | Chave simétrica HS256/issuer/audience JWT, Entra ID condicional, política de aviso de expiração de senha (worker 6h), certificado/chaves de documentos (validado no startup) e chaves TDES/Hash |
| **CORS & Rede** | `AllowedHosts`, `Cors`, `SignalRCorsUrl` | Origens permitidas (`Cors:AllowedOrigins`, fallback `http://localhost:4200` em Dev com `AllowCredentials`) |
| **Observabilidade & Logs** | `Logging`, `Serilog`, `SerilogSinkOptions`, `SerilogColumnOptions`, `LogsSmartz`, `Aspire` | Níveis de log, sinks `Console` e `MSSqlServer` (`SMARTZ.Logs` com coluna `CorrelationId`), configurações de logs internos e Aspire |
| **Importações & Hangfire** | `Importacoes` | Ativação condicional do Hangfire (`Importacoes:Hangfire:Habilitado=false` por padrão), armazenamento de arquivos e validação no startup (`ImportacoesHangfireOptions`) |
| **IA, OCR & Autoatendimento** | `Zeca`, `DocumentOcr`, `Autoatendimento`, `Blip` | URL base e segredo HMAC (`Zeca:ContextSecret`) para tickets ZECA, toggle `DocumentOcr:Enabled`, URL pública de autoatendimento e chave de integração Blip |
| **Integrações Externas** | `Integracao`, `ExtApi`, `IntegraSAP`, `UrlControladorBalanca`, `Checklist`, `DataValid`, `ZIO`, `SMTP`, `EmailSettings` | Registro dinâmico de `HttpClient` com Polly (`Integracao:BemBrasil`, `Integracao:saomartinho`), OAuth2 Conecta (`ExtApi`), SAP, balanças, DataValid, ZIO e transporte SMTP |

## 2. Validações Executadas no Startup da API

- **`CriptografiaDocumentoOptions` (`DependencyInjectionConfig.cs`):** validada na inicialização para garantir integridade da configuração de criptografia de documentos antes de atender requisições.
- **`ImportacoesHangfireOptions` (`ImportacoesHangfireConfig.cs`):** valida configurações do schema `HangFireImportacoes`, fila e parâmetros de worker quando habilitado em SQL Server.
- **`HealthChecksConfig.cs`:** disponibiliza sondas de runtime em `/health`, `/alive`, `/api/v1/HealthCheck`, `/liveness` e `/readiness` (incluindo `MensageriaReadinessHealthCheck` para ciclos Outbox/Disparo).

## 3. Comparativo de CI e Validações: `ZELLA` vs. `ZELLA-DOCS`

| Validação | `ZELLA` (`.github/workflows/`) | `ZELLA-DOCS` (`.github/workflows/ci.yml`) |
|---|---|---|
| **Deploy Contínuo (CD)** | Ativo em Windows IIS (`CI-ZELLA-GERAL`) para PRD e QAS com backup `.zip` e rollback automático na API | Sem deploy automático (uso local/interno) |
| **Testes em Pull Request** | Apenas `validate-zeca-integration.yml` (filtro `ZecaProxyTests\|ZecaAccessTicket` + `ng build` stg/prod) | **Completo:** `lint`, `architecture:check`, `docs:check:local`, `test` (Vitest + `node:test`) e `build` |
| **Testes Locais Recomendados** | `API/Scripts/Test-SmartZ.ps1 -Project Unit\|Architecture\|Integration\|Migration` + `WEB`: `lint`, `test`, `architecture:types`, `i18n:validate`, `sdd:validate` | `npm run lint && npm run architecture:check && npm run docs:check && npm test && npm run build` |
