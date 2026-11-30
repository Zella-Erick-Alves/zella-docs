---
name: create-service
description: Cria um service Angular no ZELLA-DOCS com modelos separados e sem acoplamento indevido entre features.
---

# Skill: create-service

## Objetivo e Quando Utilizar
Utilize ao criar um service em `core/services/` (global) ou `features/<feature>/services/` (específico).

## Procedimento
1. Defina o escopo correto: evite `core/services/` se o serviço pertence a uma única feature.
2. Declare todas as interfaces e tipos em `models/*.model.ts` ou `types/*.types.ts` e importe com `import type`.
3. Use `inject()` para dependências e crie `*.service.spec.ts`.

## Validações
- `npm run architecture:check`, `npm run lint` e `npm test`.
