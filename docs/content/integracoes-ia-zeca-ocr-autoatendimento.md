---
id: integracoes-ia-zeca-ocr-autoatendimento
title: IA (ZECA), OCR Documental e Autoatendimento (Blip)
section: integracoes
order: 2
summary: Arquitetura de integração com ZECA AI (tickets HMAC-SHA256 e iframe bridge postMessage), enriquecimento documental via OCR (ZELLA-AI) e autoatendimento de motoristas via Blip.
tags:
  - zeca
  - ia
  - ocr
  - autoatendimento
  - blip
  - iframe
status: verified
audience: internal
sources:
  - path: WEB/src/app/shared/chat/yms-chat-host.component.ts
    symbol: YmsChatHostComponent
    note: Host Angular do iframe ZECA com bridge postMessage smartz.chat v1
  - path: WEB/src/app/shared/chat/autoatendimento/agendamento/autoagendamento.component.ts
    note: Tela pública /autoatendimento/agendamento para motoristas
  - path: API/SmartZ.API/Configuration/AutoatendimentoAuthenticationHandler.cs
    symbol: AutoatendimentoAuthenticationHandler
    note: Esquema SmartZ.Autoatendimento e policy AutoatendimentoAgendamento
  - path: docs/architecture/decisions/adr-2026-10-zeca-access-tickets.md
    note: Decisão aprovada de tickets efêmeros HMAC-SHA256 (<=5 min) e iframe sem expor JWT
  - path: docs/architecture/decisions/documentos-ocr.md
    note: Arquitetura do gateway OCR via SmartZ.Mediator e DocumentOcr:Enabled
related:
  - integracoes-workers
  - seguranca-autenticacao-autorizacao
  - seguranca-claims-permissoes
---

## 1. Assistente ZECA AI (`ADR-2026-10` — Tickets HMAC + Iframe Bridge)

O proxy antigo `/api/v1/Chat/ask` e `/ask-stream` foi removido (`adr-2026-10-remove-zeca-chat-proxy.md`). A arquitetura vigente funciona em 3 etapas:

1. **Habilitação por perfil:** `AppLayoutComponent` exibe o botão do ZECA somente quando `perfilAcesso.permiteUtilizarIA === true`; na API, os endpoints de IA usam `.AddEndpointFilter<PerfilIaEndpointFilter>()`.
2. **Bootstrap de Ticket Efêmero (`ZecaAccessTicketClient`, timeout 15s):** o `WEB` chama `/api/v1/ZecaAccessTicket` com o cookie `HttpOnly` `smartz.token`. A API autentica o usuário e solicita via backchannel HMAC-SHA256 (`Zeca:ContextSecret`) um ticket efêmero em memória (**≤ 5 minutos**, escopo `chat` ou `ocr`).
3. **Iframe + Bridge `postMessage` (`yms-chat-host.component.ts`):** o chat do ZECA roda em iframe isolado com protocolo `smartz.chat` v1 validado por origem; o cookie JWT do SmartZ **nunca** é exposto ao iframe. O pipeline `pipeline-stg-web.yml` valida o endpoint `$API_URL/zeca/chat/` e o header CSP antes de publicar o WEB em QAS.

```mermaid Fluxo de Acesso ao ZECA AI e OCR Documental
sequenceDiagram
  participant Web as ZELLA WEB (YmsChatHost / DocumentOcrService)
  participant Api as SmartZ.API (PerfilIaEndpointFilter)
  participant Zeca as ZECA AI / ZELLA-AI

  Web->>Api: POST /api/v1/ZecaAccessTicket (cookie smartz.token)
  Api->>Zeca: Backchannel HMAC-SHA256 (Zeca:ContextSecret)
  Zeca-->>Api: Ticket efêmero (<= 5 min, escopo chat/ocr)
  Api-->>Web: Ticket (nunca expõe JWT ao iframe)
  Web->>Zeca: Iframe ZECA (bridge postMessage smartz.chat v1)

  Note over Web,Zeca: Enriquecimento Documental (OCR)
  Web->>Api: Query via SmartZ.Mediator (browser nunca chama inferência direto)
  Api->>Zeca: DocumentOcrClient (quando DocumentOcr:Enabled = true)
  Zeca-->>Api: Campos extraídos / classificação semântica (opcional)
```

## 2. Enriquecimento Documental via OCR (`DocumentOcrClient`)

- **Fluxo:** o navegador envia o documento para a API; uma Query via `SmartZ.Mediator` obtém o schema autorizado e chama `DocumentOcrClient` contra o gateway ZELLA-AI/Ollama (o browser nunca acessa o servidor de inferência diretamente).
- **Controles:** ativado por `DocumentOcr:Enabled` (e classificador semântico experimental via `DOCUMENT_OCR_SEMANTIC_ENABLED`, com capacidade de abstenção). Sem migration de banco. **Pendência registrada:** homologação em ambiente real pendente (`documentos-ocr.md`).

## 3. Autoatendimento de Motoristas (WhatsApp / Blip)

- **Entrada externa:** o bot Blip aciona `IntegracaoBlipAutoatendimentoEndpoints` (protegido por rate limiter `AutoatendimentoIntegracaoBlip` 30/min e header `X-SmartZ-Integration-Key`) para gerar o link público do motorista (`AUTOATENDIMENTO_URL_PUBLICA`).
- **Tela pública:** `WEB/src/app/shared/chat/autoatendimento/agendamento/autoagendamento.component.ts` na rota `/autoatendimento/agendamento` (o `app.config.ts` pula a chamada `/api/v1/Autenticacao/me` nessa rota).
- **Segurança dedicada:** o resgate (`/resgatar`, `AllowAnonymous`, rate limit 10/min) emite sessão de autoatendimento validada pelo esquema **`SmartZ.Autoatendimento`** (`AutoatendimentoAuthenticationHandler` via `X-Autoatendimento-Session`, Bearer ou cookie `smartz.action`) e pela policy **`AutoatendimentoAgendamento`** (`smartz.action.scope = appointment:create:self`).
