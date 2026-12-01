---
id: catalogo-clientes-e-produtos
title: Catálogo de clientes, tecnologias e repositórios
section: arquitetura
order: 21
summary: Distribuição de clientes por versão do Smartz, tecnologias, bancos, integrações e repositórios GitHub.
tags:
  - clientes
  - tecnologias
  - integracoes
  - repositorios
status: partial
audience: internal
sources:
  - path: ../ZELLA/WEB/package.json
    note: Versão e dependências do WEB ZELLA neste checkout.
  - path: ../ZELLA/API/SmartZ.API/SmartZ.API.csproj
    note: Target framework e dependências da API ZELLA neste checkout.
related:
  - guia-instalacao-clone-web-api
  - mapa-servidores-e-ambientes
---

> As tecnologias, integrações e associações de clientes abaixo foram fornecidas para este catálogo. As referências de código cobrem o checkout principal ZELLA; confirme os dados dos demais repositórios com os respectivos responsáveis.

## 1. Organização dos repositórios

### Organização `Zella-Sistemas`

| Produto/cliente | Repositório |
|---|---|
| ZELLA | [github.com/Zella-Sistemas/ZELLA](https://github.com/Zella-Sistemas/ZELLA) |
| SAOMARTINHO | [github.com/Zella-Sistemas/SAOMARTINHO](https://github.com/Zella-Sistemas/SAOMARTINHO) |
| SAOMARTINHO-HML | [github.com/Zella-Sistemas/SAOMARTINHO-HML](https://github.com/Zella-Sistemas/SAOMARTINHO-HML) |
| TEREOS | [github.com/Zella-Sistemas/TEREOS](https://github.com/Zella-Sistemas/TEREOS) |
| CORBION | [github.com/Zella-Sistemas/CORBION](https://github.com/Zella-Sistemas/CORBION) |
| AMAGGI | [github.com/Zella-Sistemas/AMAGGI](https://github.com/Zella-Sistemas/AMAGGI) |
| ZELLA-AI | [github.com/Zella-Sistemas/ZELLA-AI](https://github.com/Zella-Sistemas/ZELLA-AI) |

### Organização `zella-dev`

| Produto/cliente | WEB | API |
|---|---|---|
| ADECOAGRO | [WEB — branch `hml/adecoagro`](https://github.com/zella-dev/web/tree/hml/adecoagro) | [API — branch `hml/adecoagro`](https://github.com/zella-dev/api/tree/hml/adecoagro) |
| ATVOS | Repositório não informado | Repositório não informado |
| ATVOS UCP | Repositório não informado | Repositório não informado |
| BEMBRASIL | Repositório não informado | Repositório não informado |

## 2. Ambientes, tecnologias e integrações

O inventário informado agrupa ZELLA e AMAGGI em Smartz 3.0; SAOMARTINHO, TEREOS, CORBION, ADECOAGRO e ATVOS em Smartz 1.0/2.0.

| Ambiente | Versão / tecnologias | Banco de dados | Recursos e integrações |
|---|---|---|---|
| ZELLA | Smartz 3.0; Angular 21; .NET 10; Docker; RabbitMQ | SQL Server; MongoDB | Zeca IA; Checklist; Integrador; DataValid |
| AMAGGI | Smartz 3.0; Angular 21; .NET 10 | SQL Server; MongoDB | Zeca IA; Integrador OPUS |
| SAOMARTINHO | Smartz 2.0 com PIMS; Angular 16; .NET 6; Docker | SQL Server; MongoDB | Microsoft Entra ID; MFA; Integradores SAP e RUMU |
| TEREOS | Smartz; Angular 16; .NET 6 | SQL Server | Checklist; Integrador SAP; DataValid |
| CORBION | Smartz; Angular 16; .NET 6 | SQL Server | Checklist Offline |
| ATVOS | Smartz; Angular 16; .NET 6 | SQL Server | Checklist; Integrador Apisul |
| ATVOS UCP | Smartz; Angular 16; .NET 6 | SQL Server | Integrador Apisul |
| ADECOAGRO | Smartz; Angular 16; .NET 6 | Oracle; MongoDB | Integrador EBS |
| BEMBRASIL | Smartz; Angular 16; .NET 6 | SQL Server; MongoDB | Integrador Senior |

## Documentos relacionados

- [Guia de instalação e execução local](./guia-instalacao-clone-web-api.md)
- [Mapa de servidores e ambientes](./mapa-servidores-e-ambientes.md)
