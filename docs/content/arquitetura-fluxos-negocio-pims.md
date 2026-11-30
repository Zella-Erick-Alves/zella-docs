---
id: arquitetura-fluxos-negocio-pims
title: Fluxos de Negócio por Tipo de Fluxo (PIMS e Processos)
section: arquitetura
order: 8
summary: Mapa dos 11 fluxos de negócio documentados em docs/pims/ conectados às telas WEB/features/processos, flags de Funcionalidades por Estabelecimento e integrações externas.
tags:
  - pims
  - tipo-fluxo
  - processos
  - etanol
  - graos
  - transbordo
  - spot
status: verified
audience: internal
sources:
  - path: docs/pims/README.md
    note: Pasta de referência dos 11 PDFs/BPMNs de processos PIMS
  - path: WEB/src/app/features/processos/
    note: Implementação das telas de etanol, grãos, bagaço, açúcar, levedura e transbordo
  - path: API/SmartZ.Application/Features/Configuracao/FuncionalidadesEstabelecimento/CatalogoFuncionalidadesEstabelecimento.cs
    note: Escopo das 14 flags por TipoFluxo
related:
  - arquitetura-funcionalidades-estabelecimento
  - frontend-telas-operacionais
  - integracoes-workers
---

## Mapa Consolidado de `TipoFluxo` (Referências `docs/pims/` × Código Real)

Os PDFs e BPMNs em `docs/pims/` servem como referência funcional de processo (alterações no sistema continuam regidas por `docs/specifications/`). A tabela abaixo conecta cada fluxo real às telas, flags de `FuncionalidadesEstabelecimento` e integrações:

| Fluxo (`docs/pims/`) | Módulo WEB (`features/`) | Flags de `FuncionalidadesEstabelecimento` Aplicáveis | Integrações & Recursos Específicos |
|---|---|---|---|
| **Etanol / Etanol Próprio** (`Etanol Próprio.pdf`) | `processos/etanol` (11 subfeatures: `analise-etanol`, `calculo-multi-seta`, `calculo-seta-balanca`, `calculo-inpm`, `certificado-etanol`, `margem-pesagem-isotanques`, `regra-codif`) | `CriarProcessoOperacao`, `CriarAnaliseEtanolNoRegistroInicial`, `CalculoMultiSetaRegistroInicial`, `CalculoSetaBalancaRegistroFinal`, `CalculoLimitesIsotanque`, `CalcularVolumeFaturadoEtanolProprioTransbordo`, `AssociarTagAposCheckin` | SignalR `/hubs/importacao-regra-codif`, Escalation (`CalculoMultiSetaReprovado`, `CalculoSetaBalancaReprovado`) |
| **Transbordo Etanol** (`Transbordo Etanol.pdf`) | `processos/transbordo` (7 subfeatures) + `processos/etanol` (`analise-etanol-vagao`, `calculo-volume-etanol-vagao`) + `balanca/ordem-pesagem-ferroviaria` | `TransbordoOrdemPesagem` *(sem fallback)*, `CriarAnaliseEtanolNoRegistroInicial`, `CalculoLimitesIsotanque`, `CalcularVolumeFaturadoEtanolProprioTransbordo`, `ChecklistVagao`, `SapFaturamentoFerroviarioProprio` | Tulha, Tolflux, Conecta Checklist Vagão, SAP Faturamento Ferroviário |
| **Transbordo Açúcar** (`Transbordo Açúcar.pdf`) | `processos/acucar` (`lote-acucar`) + `processos/transbordo` (`ordens-recebimento`, `ordens-recebimento-vagao`, `rateio-saldo`, `tolerancia-pesagem`) | `TransbordoOrdemPesagem` *(sem fallback)*, `CriarProcessoOperacao`, `ChecklistVagao`, `RumoIntegracao`, `SapFaturamentoFerroviarioProprio` | Outbox **Rumo** (`DispararEventoOutbox`), SAP Faturamento, parser NF-e XML transbordo |
| **Milho (Recebimento / Expedição)** & **DDGS / WDG / Óleo** | `processos/graos` (`associar-indicadores`, `classificacao-graos`, `ordens-validacao`) | `ClassificacaoGraosNoFluxo`, `CriarProcessoOperacao`, `ChecklistAgendamento`, `AssociarTagAposCheckin` | Cockpit Milho (`sap-cockpit-milho`), Cockpit Insumos (`sap-cockpit-insumos`), Conecta Checklist |
| **Bagaço** (`Bagaço.pdf`) | `processos/bagaco` (`lote-bagaco`) | `CriarProcessoOperacao`, `AssociarTagAposCheckin` | Pesagem rodoviária e gestão de lotes |
| **Levedura** (`Levedura.pdf`) | `processos/levedura` (`producao-levedura`) + `balanca/ordem-pesagem/associacao-levedura` + `impressao-bags-paletes-levedura` | `CriarProcessoOperacao`, `AssociarTagAposCheckin` (redireciona para `/associacao-levedura/:id`) | Impressão de etiquetas/tickets de bags e paletes |
| **Spot (Entrada / Saída)** (`Spot Entrada.pdf`, `Spot Saída.pdf`) | `balanca/abrir-ordem-pesagem` + `balanca/ordem-pesagem` | `CriarProcessoOperacao`, `SpotPatioExternoPassagemSemPeso`, `AssociarTagAposCheckin` | Passagem sem peso em pátio externo (`StatusRegistroPeso.Ignorado` → `TipoEvento.LiberadoPassagem`) |
