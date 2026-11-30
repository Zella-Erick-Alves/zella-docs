---
id: integracao-exemplo
title: Integração Externa
section: integracoes
order: 10
summary: Protocolo, autenticação técnica, resiliência, correlação e tratamento de falhas da integração.
tags:
  - integracoes
status: pending-review
audience: internal
sources:
  - path: API/SmartZ.API/Configuration/ExternalApiHttpClientsConfig.cs
    note: Registro do HttpClient em DI
related:
  - integracoes-workers
---

## Visão Geral

- **Estado em runtime:** Ativo (registrado em DI) / Inativo
- **Protocolo e Autenticação:** (nunca inclua segredos ou tokens reais)
- **Resiliência (Timeout / Retry / Circuit Breaker):**
- **Propagação de `X-Correlation-ID`:**

## Fluxo de Sequência

```mermaid Fluxo de Integração
sequenceDiagram
  participant H as Handler
  participant C as Client
  participant E as Sistema Externo
  H->>C: Chamada técnica
  C->>E: HTTP Request
  E-->>C: Response
```
