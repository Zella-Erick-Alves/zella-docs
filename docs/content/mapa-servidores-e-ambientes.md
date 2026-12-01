---
id: mapa-servidores-e-ambientes
title: Mapa de servidores e ambientes ZELLA
section: devops
order: 21
summary: Hosts, ambientes, URLs WEB/API, health checks e funções dos servidores Cloud, Poseidon, Hefesto e Hades.
tags:
  - servidores
  - ambientes
  - infraestrutura
status: partial
audience: internal
sources:
  - path: ../ZELLA/.github/workflows/
    note: Referência do repositório para workflows; o mapeamento operacional foi informado pelo usuário e as URLs não foram testadas nesta documentação.
related:
  - guia-instalacao-clone-web-api
  - catalogo-clientes-e-produtos
---

> Os endereços e associações desta página foram fornecidos para documentação interna. Confirme disponibilidade e ownership com a equipe responsável antes de usar como configuração de deploy.

## 1. Mapa de servidores e ambientes

### Cloud — `10.0.1.92`

| Ambiente | Identificador CI | WEB | API | HealthCheck |
|---|---|---|---|---|
| AMAGGI | `CI-AMAGGI-STG` | [smartz-qas-amaggi](https://smartz-qas-amaggi.zellasistemas.com.br) | [api-qas-amaggi](https://api-qas-amaggi.zellasistemas.com.br) | [HealthCheck](https://api-qas-amaggi.zellasistemas.com.br/api/v1/HealthCheck) |
| PRODUTO | — | [produto](https://produto.zellasistemas.com.br) | [api-produto](https://api-produto.zellasistemas.com.br) | [HealthCheck](https://api-produto.zellasistemas.com.br/api/v1/HealthCheck) |
| SAOMARTINHO | `CI-SAOMARTINHO-STG` | [smartz-qas-saomartinho](https://smartz-qas-saomartinho.zellasistemas.com.br) | [api-qas-saomartinho](https://api-qas-saomartinho.zellasistemas.com.br) | [HealthCheck](https://api-qas-saomartinho.zellasistemas.com.br/api/v1/HealthCheck) |
| TEREOS | `CI-TEREOS-STG` | [smartz-qas-tereos](https://smartz-qas-tereos.zellasistemas.com.br) | [api-qas-tereos](https://api-qas-tereos.zellasistemas.com.br) | [HealthCheck](https://api-qas-tereos.zellasistemas.com.br/api/v1/HealthCheck) |
| ZELLA PRD | — | [smartz](https://smartz.zellasistemas.com.br) | [api](https://api.zellasistemas.com.br) | [HealthCheck](https://api.zellasistemas.com.br/api/v1/HealthCheck) |
| ZELLA QAS | — | [smartz-qas](https://smartz-qas.zellasistemas.com.br) | [api-qas](https://api-qas.zellasistemas.com.br) | [HealthCheck](https://api-qas.zellasistemas.com.br/api/v1/HealthCheck) |

### Poseidon — `192.168.1.109`

| Ambiente | WEB | API | HealthCheck |
|---|---|---|---|
| CORBION | [http://192.168.1.109:85](http://192.168.1.109:85) | [http://192.168.1.109:88](http://192.168.1.109:88) | [HealthCheck](http://192.168.1.109:88/api/v1/HealthCheck) |

Também estão associados a esse servidor os ambientes ATVOS, ATVOS UCP, BEMBRASIL, MBRF e SUZANO; não foram informadas URLs para eles.

### Hefesto — `192.168.1.205`

Servidor de build da organização Zella-Sistemas: `CI-ZELLA-BUILD`.

### Hades — `192.168.1.201`

Servidor de deploy e build do Zeca IA. Repositório: [ZELLA-AI](https://github.com/Zella-Sistemas/ZELLA-AI). HealthCheck: [http://192.168.1.201/health](http://192.168.1.201/health).

## Documentos relacionados

- [Guia de instalação e execução local](./guia-instalacao-clone-web-api.md)
- [Catálogo de clientes, tecnologias e repositórios](./catalogo-clientes-e-produtos.md)
