---
name: document-external-integration
description: Inventaria, classifica e valida integrações externas do ZELLA no catálogo do ZELLA-DOCS.
---

# Skill: Documentar Integrações Externas

1. Audite `DependencyInjectionConfig.cs`, `ExternalApiHttpClientsConfig.cs`, `Services/Integracao/`, `SmartZ.Data/External/` e `Background/` no `ZELLA` (somente leitura).
2. Classifique cada integração por categoria (`HTTP_REST`, `SOAP`, `SMTP`, `WEBHOOK`, `DEVICE`, `SDK`), sentido (`INBOUND`, `OUTBOUND`, `BIDIRECTIONAL`) e estado real (`ACTIVE_IN_CODE`, `CONDITIONALLY_ENABLED`, `IMPLEMENTED_NOT_CONFIRMED_ACTIVE`).
3. Execute `npm run docs:integrations:scan` e `npm run docs:integrations:validate`.
4. Atualize `docs/content/integracoes-catalogo-externo.md` sem copiar credenciais ou tokens reais.
