---
id: devops-criptografia-runbooks
title: Criptografia de Documentos e Runbooks Operacionais
section: devops
order: 3
summary: Provisionamento de chaves de criptografia de documentos no IIS (API/deploy/criptografia/) e consolidação dos runbooks operacionais em docs/operations/.
tags:
  - criptografia
  - runbooks
  - iis
  - hangfire
  - operacoes
status: verified
audience: internal
sources:
  - path: API/deploy/criptografia/Gerenciar-CriptografiaDocumentos.ps1
    note: Script executado automaticamente nos pipelines de deploy API (PRD e QAS)
  - path: docs/operations/deploy-importacoes-iis-sql.md
    note: Runbook operacional de ativação do Hangfire no IIS + SQL Server
  - path: docs/operations/dashboard-transaction-reconciliation.md
    note: Procedimento read-only de reconciliação de transações do Dashboard
  - path: docs/operations/pending-rollout.md
    note: Lista de verificações manuais e de ambiente ainda abertas
related:
  - devops-cicd-infraestrutura
  - devops-appsettings-ci-validacoes
  - integracoes-importacoes-planilhas
---

## 1. Criptografia de Documentos no Windows / IIS (`API/deploy/criptografia/`)

Arquivos anexos e planilhas protegidas (como importação de usuários) utilizam criptografia configurada por `CriptografiaDocumentoOptions` (validada no startup em `DependencyInjectionConfig.cs`).

- **Artefatos versionados:** `Gerenciar-CriptografiaDocumentos.ps1`, `DocumentKeyManagement.psm1`, `DocumentKeyConsole.psm1`, `DocumentKeyProvisioningWindows.cs` e `README.md`.
- **Execução no CD:** os workflows `pipeline-prd-api.yml` e `pipeline-stg-api.yml` executam automaticamente `Gerenciar-CriptografiaDocumentos.ps1` no runner `CI-ZELLA-GERAL` usando o segredo `SMARTZ_DOCUMENTOS_PFX_SENHA` antes de reiniciar o AppPool IIS.

## 2. Runbooks Operacionais (`docs/operations/`)

| Runbook | Finalidade | Pontos Críticos Registrados |
|---|---|---|
| **`deploy-importacoes-iis-sql.md`** | Ativação de importações assíncronas via Hangfire no IIS + SQL Server | `Importacoes:Hangfire:Habilitado` permanece `false` por padrão; reciclagem de AppPool IIS pode interromper workers (mitigado por lease/heartbeat e `ImportacoesReconciliador`); exige aplicação prévia das migrations C1/C2 no banco alvo. |
| **`dashboard-transaction-reconciliation.md`** | Reconciliação **somente leitura** de transações de Dashboard no SQL Server | Procedimento auditável sem mutação de dados para verificar paridade transacional de dashboards. |
| **`document-ocr.md`** | Operação do gateway de enriquecimento documental via ZELLA-AI (`DocumentOcr`) | Controlado por `DocumentOcr:Enabled`; requer conectividade backchannel da API ao serviço ZELLA-AI. |
| **`pending-rollout.md`** | Checklist de pendências manuais/ambiente abertas (registro de `15/10/2026`) | (1) Confirmar aplicação das migrations de impressão de ticket em SQL Server e Oracle; (2) Validar impressão de bags/paletes e impressora física em ambiente real; (3) Reavaliar avisos antigos de compilação Angular (`NG8113`, budget e `preloading.css`). |
