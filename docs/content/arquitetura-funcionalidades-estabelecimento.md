---
id: arquitetura-funcionalidades-estabelecimento
title: Funcionalidades por Estabelecimento (Regras e Validações)
section: arquitetura
order: 6
summary: Guia completo das 14 flags da tela Funcionalidades por Estabelecimento, ordem de precedência, fallbacks e todas as validações, cálculos e comportamentos habilitados ou desabilitados na API e no WEB.
tags:
  - funcionalidades-estabelecimento
  - feature-toggles
  - validacoes
  - balanca
  - etanol
  - checklists
status: verified
audience: internal
sources:
  - path: API/SmartZ.Domain/Models/Organizacao/FuncionalidadeEstabelecimento.cs
    symbol: FuncionalidadeEstabelecimento
    note: Entidade persistida em SMARTZ.FuncionalidadeEstabelecimento
  - path: API/SmartZ.Domain/Services/Organizacao/ResolvedorFuncionalidadeEstabelecimento.cs
    symbol: ResolvedorFuncionalidadeEstabelecimento
    note: Regra de precedência RecursoSistema -> TipoOperacao -> TipoFluxo
  - path: API/SmartZ.Application/Features/Configuracao/FuncionalidadesEstabelecimento/CatalogoFuncionalidadesEstabelecimento.cs
    symbol: CatalogoFuncionalidadesEstabelecimento
    note: Catálogo oficial das 14 chaves, ValoresPadrao e AceitaEscopo
  - path: API/SmartZ.API/Endpoints/Configuracao/FuncionalidadesEstabelecimentoEndpoints.cs
    note: Endpoints GET/PUT/PUT lote protegidos por FuncionalidadeEstabelecimento:Consultar/Atualizar
  - path: WEB/src/app/features/configuracao/funcionalidades-estabelecimento/funcionalidades-estabelecimento.component.ts
    symbol: FuncionalidadesEstabelecimentoComponent
    note: Tela de configuração por estabelecimento, recurso, operação e fluxo
related:
  - arquitetura-configuracoes-ambientes
  - frontend-telas-operacionais
  - integracoes-workers
---

## 1. Como Funciona a Resolução e Precedência

A entidade `FuncionalidadeEstabelecimento` (`SMARTZ.FuncionalidadeEstabelecimento`) possui índice único em `(EstabelecimentoId, Chave, RecursoSistema, TipoOperacao, TipoFluxo)`. Todas as **14 chaves** têm valor padrão `false` em `CatalogoFuncionalidadesEstabelecimento.ValoresPadrao` (com exceção do fallback de `CriarProcessoOperacao`).

```mermaid Ordem de Precedência — ResolvedorFuncionalidadeEstabelecimento
flowchart TD
  Q["Consulta (EstabelecimentoId, Chave, RecursoSistema, TipoOperacao, TipoFluxo)"] --> F1["1. RecursoSistema exato vence Indefinido"]
  F1 --> F2["2. TipoOperacao exata vence Indefinido"]
  F2 --> F3["3. TipoFluxo exato vence Indefinido (exceto TransbordoOrdemPesagem)"]
  F3 -->|"Registro encontrado"| R["Retorna Habilitada (true/false)"]
  F3 -->|"Nenhum registro"| D{"Chave == CriarProcessoOperacao?"}
  D -->|"Sim"| P["Fallback em ParametroSistema (AgendamentoCriarProcesso / OrdemPesagemCriarProcesso == '1')"]
  D -->|"Não"| F["Retorna padrão false"]
```

### Regras Especiais e Observações Reais do Código

- **Sem fallback de `TipoFluxo` para `TransbordoOrdemPesagem`:** usa `ObterEfetivaSemFallbackTipoFluxoAsync`; um registro com `TipoFluxo.Indefinido` nunca ativa transbordo. Quando o WEB envia `MaterialId` na consulta de `OrdemPesagem`, o handler deriva o `TipoFluxo` da `RegraProcesso` correspondente.
- **Normalização de `ChecklistAgendamento`:** sempre persistido com `TipoFluxo.Indefinido`.
- **Quirk real na tela WEB:** `funcionalidades-estabelecimento.component.html` exibe o toggle `criarProcessoOperacao` mesmo em `OrdemPesagemFerroviaria`, mas `salvar()` no `.ts` exclui essa chave do payload (alinhado a `AceitaEscopo`).
- **Distribuição de consumidores:** das 14 flags, **1 é somente WEB** (`AssociarTagAposCheckin`), **2 têm consumidores em API e WEB** (`CriarProcessoOperacao`, `TransbordoOrdemPesagem`) e **11 são avaliadas exclusivamente na API**.

---

## 2. Catálogo Completo das 14 Flags e Validações Habilitadas

### 1. `ClassificacaoGraosNoFluxo` (*Etapa de Classificação de Grãos*)

- **Escopo aceito:** `Agendamento` (qualquer `TipoOperacao` e `TipoFluxo` definido).
- **Onde atua:** `FluxoProcessoHandlerSupport` (`ExecutarFluxoProcessoCommandHandler` e `ExecutarFluxoProcessoBidirecionalCommandHandler`).
- **Quando `true`:** ao avançar/voltar para uma etapa com `EventoFluxo.Classificacao`, o processo para nessa etapa e cria automaticamente `ClassificacaoGraos` (`Status = Aguardando`).
- **Quando `false`:** o motor pula etapas de `Classificacao` seguindo para o próximo/anterior elemento válido sem criar classificação.

### 2. `CriarProcessoOperacao` (*Criar processo de operação*)

- **Escopo aceito:** `Agendamento` (qualquer fluxo) ou `OrdemPesagem` (`Spot`, `EtanolTransbordo`, `EtanolProprio`, `TransbordoAcucar`). **Fallback:** `ParametroSistema` (`AgendamentoCriarProcesso` / `OrdemPesagemCriarProcesso`).
- **Onde atua (API — 5 handlers):** `AbrirOrdemPesagemCommandHandler`, `ConfirmarAgendamentoCommandHandler`, `ConfirmarAgendamentosEmMassaCommandHandler`, `CriarAgendamentoCommandHandler` e `TratarEventoCommandHandler`.
- **Quando `true`:** exige exatamente 1 `RegraProcesso`/`FluxoProcesso` válida e cria `ProcessoOperacao` (card no Kanban). Em eventos de hardware autônomo (`TratarEvento`), executa o fluxo e retorna `LiberacaoNegada` se não houver processo ativo ou se o avanço falhar.
- **Quando `false`:** confirma agendamento/abre pesagem sem criar processo operacional e eventos de hardware retornam sem passar pelo motor de fluxo.
- **Onde atua (WEB):** `ordem-pesagem/editar` (desabilita controles da ordem existente quando `true`) e `agendamento/editar` (controla redirecionamento pós-check-in para o Kanban e exibição de seção legada quando `false`).

### 3. `TransbordoOrdemPesagem` (*Transbordo na Ordem de Pesagem*)

- **Escopo aceito:** `OrdemPesagem` com `TipoFluxo` em `{EtanolTransbordo, TransbordoAcucar}` (**sem fallback `Indefinido`**).
- **Onde atua (API):** `AbrirOrdemPesagemCommandHandler`. Quando `true`, permite abrir ordem com movimentação `TRANSBORDO` validando cliente/fornecedor/material; quando `false`, bloqueia com `Error_OrdemPesagem_TransbordoDisabled`.
- **Onde atua (WEB):** `abrir-ordem-pesagem/editar`. Quando `false`, remove `TRANSBORDO` do dropdown `TipoMovimentacaoDropDown` e reseta a etapa.

### 4. `ChecklistVagao` (*Checklist de Vagão*)

- **Escopo aceito:** `OrdemPesagemFerroviaria` (`TipoOperacao.Indefinido`, `TipoFluxo.Indefinido`).
- **Onde atua (API — 6 handlers):** `AbrirOrdemPesagemFerroviariaCommandHandler`, `SolicitarChecklistVagaoCommandHandler`, `ReprocessarChecklistVagaoCommandHandler` e os 3 workers/handlers de polling, reenvio e reconciliação de checklist de vagão.
- **Quando `true`:** bloqueia abertura de ordem ferroviária sem checklist `Aprovado` (`Error_Railcar_ChecklistApprovalRequired`), cria solicitações ao Conecta, permite reprocessamento e ativa polling/reenvio/reconciliação em background.
- **Quando `false`:** abre ordem sem exigir checklist aprovado, ignora solicitações/workers e lança `ConflitoDeDominioException` no reprocessamento manual.

### 5. `ChecklistAgendamento` (*Enviar checklist do agendamento ao Conecta*)

- **Escopo aceito:** `Agendamento` (normalizado para `TipoFluxo.Indefinido`). Exige também `ConectaChecklist` habilitado na Central de Integrações.
- **Onde atua (API — 4 handlers):** `EnviarChecklistAgendamentoCommandHandler`, `EnviarCancelamentoChecklistCommandHandler`, `ReenviarChecklistAgendamentoCommandHandler` e `ObterItensKanbanQueryHandler`.
- **Quando `true`:** envia/cancela/reenvia checklist no Conecta (gravando `LogChecklistAgendamento`) e habilita `PermiteReenviarChecklist` nos cards do Kanban.
- **Quando `false`:** não chama o Conecta e desativa o botão de reenvio no Kanban.

### 6. `AssociarTagAposCheckin` (*Abrir associações após o check-in*)

- **Escopo aceito:** `Agendamento` em 12 fluxos (`Soja` excluído pois redireciona incondicionalmente no WEB).
- **Onde atua (SOMENTE WEB — 0 consumidores na API):** `AssociacaoTagAposCheckinService` (Grade de Operação) e `agendamento/editar` (`realizarCheckIn`).
- **Quando `true` (e claim `OrdemPesagem:Atualizar`):** redireciona automaticamente pós-check-in para `/balanca/ordem-pesagem/associacao-levedura/:id` (Levedura) ou `/balanca/ordem-pesagem/associacao/:id` (demais fluxos).

### 7. `SpotPatioExternoPassagemSemPeso` (*Passagens sem peso no pátio externo — Spot*)

- **Escopo aceito:** `OrdemPesagem` com `TipoFluxo.Spot`.
- **Onde atua (API):** `TratarEventoCommandHandler.AdicionarEventoVeiculo`.
- **Quando `true`:** para tag em ordem `Spot` de pátio externo que já possui registro de peso e menos de 2 registros `Ignorado`, insere `RegistroPeso` com status `Ignorado` e retorna `TipoEvento.LiberadoPassagem` (sem avançar fluxo).
- **Quando `false`:** segue fluxo normal (`TipoEvento.Liberado`).

### 8. `CriarAnaliseEtanolNoRegistroInicial` (*Criar análise de Etanol no registro inicial*)

- **Escopo aceito:** `Agendamento` (`Indefinido`, `Etanol`, `EtanolProprio`, `EtanolTransbordo`) ou `OrdemPesagem` (`EtanolProprio`, `EtanolTransbordo`).
- **Onde atua (API):** `RegistrarPesosOrdemPesagemCommandHandler`.
- **Quando `true`:** na pesagem inicial (`TipoRegistroPeso.Inicial`), cria automaticamente uma `AnaliseEtanol` (`StatusAnalise = Pendente`) se ainda não existir.
- **Quando `false`:** a análise precisa ser cadastrada manualmente (o peso final continua validando existência/completude quando aplicável).

### 9. `CalculoMultiSetaRegistroInicial` (*Calcular MultiSeta no registro inicial*)

- **Escopo aceito:** `Agendamento` (`Indefinido`, `Etanol`).
- **Onde atua (API):** `RegistrarPesosOrdemPesagemCommandHandler` (apenas veículos não-isotanque no fluxo `Etanol`).
- **Quando `true`:** executa `_geradorCalculoMultiSeta.GerarAsync`, dispara escalation `"CalculoMultiSetaReprovado"` se reprovado e preenche `AnaliseEtanol.CapacidadeSeta`.
- **Quando `false`:** pula o cálculo MultiSeta na pesagem inicial.

### 10. `CalculoSetaBalancaRegistroFinal` (*Calcular Seta x Balança no registro final*)

- **Escopo aceito:** `Agendamento` (`Indefinido`, `Etanol`).
- **Onde atua (API):** `RegistrarPesosOrdemPesagemCommandHandler.ProcessarRegistroFinalEtanolSeNecessario` (não-isotanque).
- **Quando `true`:** executa `ExecutarCalculoSetaBalancaCommand`, define `ordem.Volume = calculo.VolumeFaturado` e `DiferencaVolume`; se fora da tolerância (e sem `PermitirExcessoPbtc`), reprova a ordem e dispara escalation `"CalculoSetaBalancaReprovado"`.
- **Quando `false`:** mantém volume baseado apenas na densidade (`PesoLiquido / MassaEspecifica20`) sem reprovação/escalation Seta × Balança.

### 11. `CalculoLimitesIsotanque` (*Calcular e validar limites de Isotanque*)

- **Escopo aceito:** `Agendamento` (`Indefinido`, `Etanol`, `EtanolProprio`, `EtanolTransbordo`).
- **Onde atua (API — 2 handlers):** `RegistrarPesosOrdemPesagemCommandHandler` e `EditarOrdemPesagemCommandHandler.RevalidarAfericaoReprovadaNaEdicaoAsync`.
- **Quando `true` (equipamento com `PossuiIsotanques`):** calcula `CapacidadeMinimaIsotanque` e `CapacidadeMaximaIsotanque` na pesagem inicial/final (gravando `TipoLogOrdemPesagem.CalculoIsotanque`), reprova com `VolumeForaCapacidadeIsotanque` se fora da faixa, conclui se dentro da faixa e revalida automaticamente na edição da ordem.
- **Quando `false`:** pula o cálculo e a reprovação automática de limites de isotanque.

### 12. `CalcularVolumeFaturadoEtanolProprioTransbordo` (*Volume faturado Etanol Próprio e Transbordo*)

- **Escopo aceito:** `OrdemPesagem` (`EtanolProprio`, `EtanolTransbordo`).
- **Onde atua (API):** `RegistrarPesosOrdemPesagemCommandHandler.ProcessarRegistroFinalEtanolSeNecessario`.
- **Quando `true`:** na pesagem final, exige `AnaliseEtanol` completa, calcula `ordem.Volume = Math.Round(PesoLiquido / MassaEspecifica20, 0, AwayFromZero)` e aplica validação de isotanque se habilitada.
- **Quando `false`:** registra o peso final sem exigir completude da análise nem calcular o volume faturado.

### 13. `RumoIntegracao` (*Enviar integração Rumo*)

- **Escopo aceito:** `OrdemPesagemFerroviaria` (`Indefinido`/`Indefinido`) ou `OrdemPesagem` (qualquer operação/fluxo definido). Exige também `RumoTransbordo` habilitado na Central de Integrações.
- **Onde atua (API — 2 handlers):** `CriarEventoRumoCommandHandler` (enfileira `DispararEventoOutbox`) e `ProcessarEventosRumoPendentesCommandHandler` (envia carga/descarga ao `IRumoIntegracaoClient`).
- **Quando `false`:** não enfileira nem despacha eventos Rumo.

### 14. `SapFaturamentoFerroviarioProprio` (*Faturamento SAP ferroviário próprio*)

- **Escopo aceito:** `OrdemPesagemFerroviaria` (`Indefinido`/`Indefinido`). O outbox exige também `SapFaturamentoFerroviarioProprio` na Central de Integrações.
- **Onde atua (API — 3 handlers):** `ProcessarOutboxFaturamentoFerroviarioSapCommandHandler` (pula eventos pendentes se `false`), `ReenviarFaturamentoSapPorOvCommandHandler` (retorna HTTP `403` se `false`) e `DiagnosticarFaturamentoFerroviarioQueryHandler` (retorna HTTP `403` com `FuncionalidadeEstabelecimentoDesabilitada` se `false`).
