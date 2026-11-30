---
id: modulo-exemplo
title: Módulo Funcional
section: frontend
order: 10
summary: Responsabilidade funcional e corte vertical (WEB -> API -> Application -> Domain -> Data).
tags:
  - modulo
status: pending-review
audience: internal
sources:
  - path: WEB/src/app/features/
    note: Feature Angular correspondente
related:
  - frontend-features-catalogo
---

## Responsabilidade

## Camadas Envolvidas

| Camada | Localização | Observações |
|---|---|---|
| WEB | `WEB/src/app/features/<nome>` | Componentes, services, guards e specs |
| API | `API/SmartZ.API/Endpoints/<nome>` | Rotas e políticas de autorização |
| Application | `API/SmartZ.Application/Features/<nome>` | Commands, Queries, Handlers e Validators |
| Domain & Data | `API/SmartZ.Domain/Models/<nome>` | Entidades, repositórios e workers |
