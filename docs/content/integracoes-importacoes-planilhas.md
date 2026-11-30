---
id: integracoes-importacoes-planilhas
title: Catálogo de Importações de Planilhas Excel (docs/imports)
section: integracoes
order: 3
summary: Distinção entre as 8 importações assíncronas via Hangfire/Central de Importações, importações com SignalR dedicado (Regra CODIF) e as demais planilhas modelo em docs/imports/.
tags:
  - importacoes
  - excel
  - hangfire
  - signalr
  - planilhas
status: verified
audience: internal
sources:
  - path: docs/imports/README.md
    note: 28 planilhas modelo .xlsx versionadas e copiadas para SmartZ.MigrationTests
  - path: API/SmartZ.API/Configuration/ImportacoesHangfireConfig.cs
    note: Registro dos 8 processadores assíncronos em SQL Server (fila importacoes)
  - path: WEB/src/app/features/logistica/cliente/importacoes/models/configuracao-importacao.model.ts
    note: Mapeamento das 8 rotas de upload na Central de Importações (<= 10 MB)
  - path: docs/development/excel-imports.md
    note: Diretrizes de responsabilidade entre endpoint, application e persistência
related:
  - frontend-telas-operacionais
  - devops-criptografia-runbooks
  - qualidade-testes-api
---

## 1. As 8 Importações Assíncronas (Central de Importações + Hangfire)

Suportam arquivos `.xlsx`/`.xls` até **10 MB**, persistem acompanhamento em `Importacao`, `ImportacaoArquivo`, `ImportacaoLote` e `ImportacaoErro` (**exclusivo SQL Server**), notificam progresso em `/hubs/central-importacoes` (`ImportacaoAtualizada`) com fallback de polling a cada 30s e possuem retomada automática por lease:

| Entidade | Endpoint de Upload (`POST` multipart `arquivo`) | Planilha Modelo (`docs/imports/`) |
|---|---|---|
| **Clientes** | `/api/v1/Cliente/importar` | `[Importação] Clientes.xlsx` |
| **Transportadores** | `/api/v1/Transportador/importar` | `(Importação) Transportadores Atualizado (2).xlsx` |
| **Motoristas** | `/api/v1/Motorista/importar` | `[Importação] Motoristas Atualizado  (2).xlsx` |
| **Fornecedores** | `/api/v1/Fornecedor/importar` | `(Importação) Fornecedor Atualizado.xlsx` |
| **Materiais** | `/api/v1/Material/importar` | `(Importação) Planilhas Materiais.xlsx` |
| **Equipamentos** | `/api/v1/Equipamento/importar-assincrono` | `[Importação] Equipamento1.xlsx` |
| **Usuários** *(arquivo criptografado)* | `/api/v1/Usuario/importar-assincrono` | `[Importação] Usuários.xlsx` |
| **Categorias de Equipamento** | `/api/v1/CategoriaEquipamento/importar-assincrono` | `[Importação] Categoria EquipamentoATT.xlsx` |

## 2. Importação com Hub SignalR Próprio

- **Regra CODIF (`[Importação] Regra CODIF.xlsx`):** utiliza hub dedicado `/hubs/importacao-regra-codif` (`ImportacaoRegraCodifHub`, único hub que aceita `?access_token=` na query string).
- *(Nota: `ImportacaoOrdensRecebimentoVagaoHub.cs` e `ImportacaoProducaoLeveduraHub.cs` existem no disco, mas não possuem `MapHub` em `Program.cs`.)*

## 3. Demais Planilhas Modelo Versionadas (`docs/imports/` — 20 modelos)

Utilizadas em importações síncronas/pontuais por módulo (`GenericService.importarDados` → `POST /api/v1/{recurso}/Importar` ou endpoints dedicados):

- **Organização:** `Empresas`, `Estabelecimentos`, `Grupos Cliente`, `Grupos Empresa`, `Grupos Fornecedor`, `Grupos Transportador`.
- **Frota:** `Fabricantes`, `Modelo Carroceria`, `Modelos Fabricantes`, `Tipo Equipamento`, `Vagões`, `Veículos`.
- **Logística & Contratos:** `Agendamentos`, `Categoria Contrato`, `Unidade de Medida`.
- **Processos:** `Fator de Redução`, `Temperatura de Medição`, `Produção de Levedura`.
