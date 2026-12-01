---
name: document-escalation-flow
description: Atualiza a documentação técnica, máquina de estados e matriz de permissões da Central de Escalation no ZELLA-DOCS.
---

# Skill: Documentar Central de Escalation

1. Inspecione no `ZELLA` (somente leitura): `WEB/src/app/features/configuracao/mensageria-central/`, `API/SmartZ.API/Endpoints/Balanca/Escalation*.cs`, `API/SmartZ.Domain/Models/Escalation/` e workers de mensageria/e-mail.
2. Execute `npm run docs:escalation:scan` para atualizar `docs/generated/escalation-center/{components,flows,permissions}.json`.
3. Mantenha `docs/content/arquitetura-central-escalation.md` sincronizado com `EscalationStatus`, invariantes de `InstanciaEscalation` e `ADR-2026-10`.
4. Valide com `npm run docs:escalation:validate` e `npm run docs:check`.
