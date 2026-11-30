---
id: backend-regras-calculos-dominio
title: Motor de Regras e Cálculos de Domínio (SmartZ.Domain)
section: backend
order: 5
summary: Catálogo dos serviços de domínio e motores de cálculo em SmartZ.Domain/Services e Calculations (conversão de unidades, peso esperado, consumo de contrato, conformidade documental e faturamento ferroviário).
tags:
  - domain
  - calculos
  - unidade-medida
  - contratos
  - documentos
status: verified
audience: internal
sources:
  - path: API/SmartZ.Domain/Services/UnidadesMedida/ConversorUnidadeMedida.cs
    symbol: ConversorUnidadeMedida
    note: Conversão determinística de unidades de medida com precisão decimal(28,12)
  - path: API/SmartZ.Domain/Services/Logistica/Contrato/ConsumoComercialContrato.cs
    symbol: ConsumoComercialContrato
    note: Cálculo de consumo de saldo comercial em contratos logísticos
  - path: API/SmartZ.Domain/Services/Documentos/AvaliadorExigenciasDocumentais.cs
    symbol: AvaliadorExigenciasDocumentais
    note: Motor de avaliação de exigências e conformidade documental
  - path: API/SmartZ.Domain/Calculations/Processos/Transbordo/FaturamentoVagaoStatusCalculator.cs
    symbol: FaturamentoVagaoStatusCalculator
    note: Cálculo de status de faturamento ferroviário por vagão
  - path: API/SmartZ.Domain/Services/Organizacao/ResolvedorFuncionalidadeEstabelecimento.cs
    symbol: ResolvedorFuncionalidadeEstabelecimento
    note: Resolução hierárquica de feature toggles por estabelecimento
related:
  - backend-domain-data
  - arquitetura-funcionalidades-estabelecimento
  - backend-classes-funcoes-compartilhadas
---

## Motores de Domínio Reutilizáveis (`SmartZ.Domain/Services` e `Calculations`)

A camada `SmartZ.Domain` encapsula regras de negócio puras (sem dependência de ASP.NET Core ou `SmartZ.Application`), testadas diretamente em `SmartZ.UnitTests/Domain/`:

| Serviço / Classe | Caminho | Responsabilidade Principal |
|---|---|---|
| **`ConversorUnidadeMedida`** (+ `EquivalenciaContextualKg`, `PrecisaoUnidadeMedida`, `ResultadoConversaoUnidadeMedida`) | `API/SmartZ.Domain/Services/UnidadesMedida/` | Conversão de unidades de medida com equivalência contextual em quilogramas e precisão `decimal(28,12)` / `NUMBER(28,12)` (validada em `UnidadeMedidaConversorTests` e `UnidadeMedidaPersistenceMappingTests`). |
| **`PoliticaAfericaoPesoEsperadoV1`** | `API/SmartZ.Domain/Services/UnidadesMedida/` | Política de cálculo e aferição do peso esperado em operações logísticas e de pesagem. |
| **`ConsumoComercialContrato`** | `API/SmartZ.Domain/Services/Logistica/Contrato/` | Regra de domínio para cálculo de consumo comercial e saldo disponível de contratos de transporte/fornecimento. |
| **`AvaliadorExigenciasDocumentais`** | `API/SmartZ.Domain/Services/Documentos/` | Avalia conformidade documental de agendamentos, veículos, motoristas e operações conforme `RegraDocumento` e anexos enviados. |
| **`FaturamentoVagaoStatusCalculator`** | `API/SmartZ.Domain/Calculations/Processos/Transbordo/` | Determina o estado consolidado de faturamento ferroviário a partir dos eventos e tentativas fiscais do vagão. |
| **`ResolvedorFuncionalidadeEstabelecimento`** | `API/SmartZ.Domain/Services/Organizacao/` | Resolve precedência de feature toggles (`RecursoSistema` → `TipoOperacao` → `TipoFluxo`). |
| **Suite `Rumo*`** (`RumoPayloadFactory`, `RumoPayloadCodec`, `RumoIntegracaoHelper`, `RumoErroSeguro`, `RumoLogPayloadFormatter`, `RumoPayloadTipoIdentificador`) | `API/SmartZ.Domain/Services/Integracao/Rumo/` | Montagem determinística de payloads, codificação, formatação segura de logs e tratamento de erros da integração Rumo. |
| **`MensageriaExtensions`** | `API/SmartZ.Domain/Services/Mensageria/` | Extensões auxiliares para eventos e estados da mensageria. |
