---
id: backend-classes-funcoes-compartilhadas
title: Classes, Helpers e Utilitários Compartilhados da API
section: backend
order: 6
summary: Catálogo de classes transversais reutilizáveis em SmartZ.Application/Common e SmartZ.Domain (autorização contextual, exceções, fila pós-commit, templates de e-mail, CNPJ alfanumérico e conversores).
tags:
  - helpers
  - common
  - reuso
  - application
  - domain
status: verified
audience: internal
sources:
  - path: API/SmartZ.Application/Common/Authorization/EscopoVisualizacaoUsuario.cs
    symbol: EscopoVisualizacaoUsuario
    note: Isolamento contextual reutilizável por Estabelecimento/Cliente/Fornecedor/Transportador/Material
  - path: API/SmartZ.Application/Common/Services/PostCommitNotificationQueue.cs
    symbol: PostCommitNotificationQueue
    note: Enfileiramento de efeitos/notificações executados somente após commit SQL
  - path: API/SmartZ.Application/Common/Services/PasswordPolicyValidator.cs
    symbol: PasswordPolicyValidator
    note: Validação centralizada de política de senha
  - path: API/SmartZ.Application/Common/EmailTemplates/EmailTemplateBuilder.cs
    symbol: EmailTemplateBuilder
    note: Construção padronizada de templates HTML de e-mail
  - path: API/SmartZ.Domain/Extensions/CnpjAlfanumerico.cs
    symbol: CnpjAlfanumerico
    note: Validação e formatação de CNPJ numérico e alfanumérico (novo padrão RFB)
related:
  - backend-regras-calculos-dominio
  - arquitetura-classes-base-toasts-endpoints
  - backend-application-cqrs
---

## 1. Utilitários e Serviços Comuns em `SmartZ.Application/Common/`

| Classe / Interface | Caminho | Quando Reutilizar |
|---|---|---|
| **`EscopoVisualizacaoUsuario`** | `Common/Authorization/EscopoVisualizacaoUsuario.cs` | Em qualquer Query/CommandHandler que precise restringir dados aos Estabelecimentos, Clientes, Fornecedores, Transportadores ou Materiais permitidos ao usuário (`ObterEstabelecimentosAsync`, `ObterClientesAsync`, etc.). |
| **`ITransactionalCommand`** & **`ISerializableTransactionalCommand`** | `Common/Interfaces/` | Interfaces marcadoras para acionar automaticamente transação raiz (`ReadCommitted` ou `Serializable`) e auditoria `Transacao` no `TransactionBehavior`. |
| **`IPostCommitNotificationQueue`** (`PostCommitNotificationQueue`) | `Common/Services/PostCommitNotificationQueue.cs` | Para agendar notificações/eventos que **só** devem disparar após o commit efetivo da transação SQL raiz. |
| **`EmailTemplateBuilder`** | `Common/EmailTemplates/EmailTemplateBuilder.cs` | Construção padronizada de e-mails HTML do sistema (coberto por `EmailTemplateBuilderTests`). |
| **`PasswordPolicyValidator`** | `Common/Services/PasswordPolicyValidator.cs` | Validação centralizada de complexidade e expiração de senha. |
| **`PagedListConverter`** | `Common/Mappings/PagedListConverter.cs` | Conversor AutoMapper para projeções paginadas (`PagedList<T>`). |
| **`ResultadoImportacao`** | `Common/Results/ResultadoImportacao.cs` | Contrato padronizado de retorno de importações de planilhas. |
| **Exceções de Aplicação** (`RegraNegocioException`, `RecursoNaoEncontradoException`, `ConflitoDeDominioException`) | `Common/Exceptions/` | Mapeadas automaticamente pelo `ApiExceptionHandler` para HTTP `400`, `404` e `409` em RFC 9457 Problem Details. |

## 2. Helpers e Extensões em `SmartZ.Domain/`

| Classe | Caminho | Responsabilidade |
|---|---|---|
| **`CnpjAlfanumerico`** | `SmartZ.Domain/Extensions/CnpjAlfanumerico.cs` | Validação e cálculo de dígito verificador compatível com o padrão de CNPJ alfanumérico (coberto por `CnpjAlfanumericoTests`). |
| **`TextoExtensions`** | `SmartZ.Domain/Extensions/TextoExtensions.cs` | Manipulação, normalização e sanitização auxiliar de strings. |
| **`DropdownEnumUtility`** | `SmartZ.Domain/Utilities/DropdownEnumUtility.cs` | Conversão de enums de domínio em listas chave/descrição para dropdowns. |
| **`EvaluatorCS`** | `SmartZ.Domain/Helpers/EvaluatorCS.cs` | Avaliação dinâmica de expressões C# via Roslyn (`Microsoft.CodeAnalysis.CSharp.Scripting`). |
| **`RegistroLogSanitizer`** | `SmartZ.Domain/Models/Seguranca/Log/RegistroLogSanitizer.cs` | Sanitização obrigatória de JSON e texto livre antes de gravar ou expor logs (`SanitizarJson`, `SanitizarTexto`). |
