# Relatório Técnico — Ambientes e Configurações (WEB × API)

- **Data da análise:** 01/12/2026
- **Commit ZELLA analisado:** `8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2` (branch `stg`)
- **Escopo:** `WEB/src/environments/*`, `WEB/angular.json`, `API/SmartZ.API/appsettings*.json`, `API/SmartZ.API/Program.cs` e classes `*Options`/`*Settings`.

## Resultados consolidados

- **24 chaves WEB** catalogadas a partir de `environment.common.ts` e 6 configurações de build em `angular.json`.
- **104 chaves API** catalogadas em `appsettings.json`, `Development`, `Staging` e `Production` (sem qualquer valor sensível copiado).
- **15 classes Options/Settings** identificadas no backend.
- **Ordem de precedência** verificada em 6 níveis, incluindo override em memória do sink `MSSqlServer` do Serilog no `Program.cs`.

## Achados e Divergências

1. **`environment.prod.ts` não sobrescreve `production: true`:** herda `production: false` de `environment.common.ts`.
2. **Chaves sensíveis no bundle WEB:** `esriApiKey`, `chaveTDES` e `ivTDES` residem em `environment.common.ts` e ficam acessíveis no cliente.
3. **`DocumentOcr` presente apenas em Staging:** seção configurada em `appsettings.Staging.json`, ausente em `Development` e `Production`.
4. **Options sem `ValidateOnStart`:** apenas `MensageriaRetencaoOptions` valida limites na inicialização; as demais usam `.Bind(...)`.

## Artefatos criados

- Página editorial: `docs/content/devops-ambientes-web-e-api.md`
- Catálogos JSON: `docs/generated/configuration/{web-environments,api-configurations,configuration-matrix}.json`
- Visão interativa: `/configuracoes/catalogo`
- Validador automatizado: `npm run docs:config:scan` / `npm run docs:config:validate`
