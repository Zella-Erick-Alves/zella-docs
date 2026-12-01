import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, resolveZellaSourcePath } from '../lib.mjs';

export const ESC_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'escalation-center');

export function scanEscalationCenter(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();

  const components = [
    {
      id: 'web-central-shell',
      layer: 'WEB',
      name: 'MensageriaCentralComponent (Central de Escalation)',
      path: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.component.ts',
      route: '/configuracao/integracao/mensageria/modelo-mensagem/central',
      responsibility: 'Shell unificado da Central de Escalation com abas: Início, Modelos de Mensagem, Canais, Mensagens/Disparos, Eventos, Cadastros de Escalation e Workflow de Aprovação.',
    },
    {
      id: 'web-workflow-aprovacao',
      layer: 'WEB',
      name: 'WorkflowAprovacaoComponent',
      path: 'WEB/src/app/features/configuracao/mensageria-central/workflow/workflow-aprovacao.component.ts',
      route: '/configuracao/integracao/mensageria/modelo-mensagem/central/workflow',
      responsibility: 'Gestão de regras multinível de aprovação, vínculo com cadastro operacional de Escalation (ADR-2026-10), visualização de instâncias, decisão (aprovar/reprovar) e cancelamento.',
    },
    {
      id: 'web-cadastros-escalation',
      layer: 'WEB',
      name: 'Escalation Listar/Editar (Legado Operacional)',
      path: 'WEB/src/app/features/configuracao/escalation/listar/listar.component.ts',
      route: '/configuracao/integracao/mensageria/modelo-mensagem/central/cadastros-escalation',
      responsibility: 'Cadastro operacional de notificadores, eventos do sistema e materiais associados ao Escalation. Rotas antigas /configuracao/escalation redirecionam para a Central.',
    },
    {
      id: 'api-escalation-workflow-endpoints',
      layer: 'API',
      name: 'EscalationWorkflowEndpoints',
      path: 'API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs',
      route: '/api/v1/EscalationWorkflow',
      responsibility: 'Minimal APIs do workflow multinível: listar/criar regras, listar configurações operacionais, iniciar/listar/obter instâncias, registrar decisão e cancelar.',
    },
    {
      id: 'api-escalations-endpoints',
      layer: 'API',
      name: 'EscalationsEndpoints',
      path: 'API/SmartZ.API/Endpoints/Balanca/EscalationsEndpoints.cs',
      route: '/api/v1/Escalation',
      responsibility: 'Minimal APIs CRUD do cadastro operacional de Escalation (notificadores, eventos e materiais).',
    },
    {
      id: 'domain-instancia-escalation',
      layer: 'Domain',
      name: 'InstanciaEscalation & RegraEscalation',
      path: 'API/SmartZ.Domain/Models/Escalation/InstanciaEscalation.cs',
      route: 'SmartZ.Domain.Models.Aprovacao',
      responsibility: 'Agregado rico que impõe máquina de estados (Pendente → Aprovada/Reprovada/Cancelada), segregação de função (solicitante não pode aprovar), validação de perfil por nível, idempotência e emissão de eventos de integração.',
    },
    {
      id: 'worker-escalation-email',
      layer: 'Worker',
      name: 'NotificacaoEscalationEmailWorker',
      path: 'API/SmartZ.API/Background/Notificacoes/NotificacaoEscalationEmailWorker.cs',
      route: 'Polling a cada 1 min',
      responsibility: 'Processa fila de notificações por e-mail do Escalation operacional via MediatorPollingBackgroundService.',
    },
    {
      id: 'worker-mensageria-outbox',
      layer: 'Worker',
      name: 'OutboxMensageriaWorker & DisparoMensageriaWorker',
      path: 'API/SmartZ.API/Background/Mensageria/OutboxMensageriaWorker.cs',
      route: 'Outbox → Mensageria (Email/WhatsApp/InApp)',
      responsibility: 'Consome eventos de integração (smartz.escalation.pendente.v1, smartz.escalation.decisao.v1, smartz.escalation.encerrado.v1) persistidos no Outbox e despacha pelos canais configurados.',
    },
  ].map((c) => ({
    ...c,
    exists: fs.existsSync(path.join(zellaRoot, c.path)),
    status: fs.existsSync(path.join(zellaRoot, c.path)) ? 'verified' : 'missing',
  }));

  const flows = {
    states: [
      { value: 1, name: 'Pendente', description: 'Instância criada no nível 1 ou avançando para o próximo nível de aprovação.' },
      { value: 2, name: 'Aprovada', description: 'Todos os níveis aprovaram sequencialmente. Permite concluir a ação de negócio (TentarRegistrarAcaoNegocioConcluida).' },
      { value: 3, name: 'Reprovada', description: 'Qualquer nível reprovou. Encerra a instância e emite smartz.escalation.encerrado.v1.' },
      { value: 4, name: 'Cancelada', description: 'Cancelada exclusivamente pelo solicitante original enquanto Pendente; níveis pendentes viram Ignorados.' },
    ],
    transitions: [
      { from: 'Inicio', to: 'Pendente', trigger: 'IniciarEscalationCommand', actor: 'Solicitante / Processo Operacional', event: 'smartz.escalation.pendente.v1' },
      { from: 'Pendente (Nível k < N)', to: 'Pendente (Nível k+1)', trigger: 'DecidirEscalationCommand (aprovar=true)', actor: 'Aprovador do Perfil do Nível k (≠ Solicitante)', event: 'smartz.escalation.decisao.v1 + smartz.escalation.pendente.v1' },
      { from: 'Pendente (Nível N)', to: 'Aprovada', trigger: 'DecidirEscalationCommand (aprovar=true)', actor: 'Aprovador do Perfil do Nível N (≠ Solicitante)', event: 'smartz.escalation.decisao.v1' },
      { from: 'Pendente', to: 'Reprovada', trigger: 'DecidirEscalationCommand (aprovar=false)', actor: 'Aprovador do Perfil do Nível atual', event: 'smartz.escalation.decisao.v1 + smartz.escalation.encerrado.v1' },
      { from: 'Pendente', to: 'Cancelada', trigger: 'CancelarEscalationCommand', actor: 'Somente SolicitanteId original', event: 'smartz.escalation.encerrado.v1' },
    ],
    integrationEvents: [
      'smartz.escalation.pendente.v1',
      'smartz.escalation.decisao.v1',
      'smartz.escalation.encerrado.v1',
    ],
    invariants: [
      'Solicitante não pode aprovar a própria instância (usuarioId != SolicitanteId).',
      'Aprovador deve pertencer ao PerfilAcessoId do NivelAtual e ter acesso ao EstabelecimentoId.',
      'ChaveIdempotencia obrigatória (máx. 200 chars) impede duplicidade de instâncias.',
      'Justificativa limitada a 2000 caracteres.',
      'ADR-2026-10: vínculo operacional por tupla (EscalationOperacionalId, EventoSistemaOperacionalId, MaterialId) sem FK rígida para o legado.',
    ],
  };

  const permissions = [
    { scope: 'WEB Rota /central/workflow', claim: 'Escalation', action: 'Consultar', source: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts' },
    { scope: 'WEB Rota /central/cadastros-escalation', claim: 'Escalation', action: 'Consultar / Adicionar / Atualizar', source: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts' },
    { scope: 'WEB Rota /central/modelos', claim: 'TemplateMensagem', action: 'Consultar / Adicionar / Atualizar', source: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts' },
    { scope: 'WEB Rota /central/canais e /mensagens', claim: 'MensageriaNotificacoes', action: 'Consultar', source: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts' },
    { scope: 'WEB Rota /central/eventos', claim: 'EventoSistema', action: 'Consultar / Adicionar / Atualizar', source: 'WEB/src/app/features/configuracao/mensageria-central/mensageria-central.routes.ts' },
    { scope: 'API GET /api/v1/EscalationWorkflow/**/regras|configuracoes-operacionais|instancias', claim: 'Escalation', action: 'Consultar', source: 'API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs' },
    { scope: 'API POST /api/v1/EscalationWorkflow/**/regras|instancias', claim: 'Escalation', action: 'Adicionar', source: 'API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs' },
    { scope: 'API POST /api/v1/EscalationWorkflow/**/decisao|cancelamento', claim: 'Escalation', action: 'Atualizar', source: 'API/SmartZ.API/Endpoints/Balanca/EscalationWorkflowEndpoints.cs' },
    { scope: 'API CRUD /api/v1/Escalation', claim: 'Escalation', action: 'Consultar / Adicionar / Atualizar / Excluir', source: 'API/SmartZ.API/Endpoints/Balanca/EscalationsEndpoints.cs' },
  ];

  const compPayload = { generatedAt: new Date().toISOString(), components };
  const flowPayload = { generatedAt: new Date().toISOString(), ...flows };
  const permPayload = { generatedAt: new Date().toISOString(), permissions };

  if (!options.dryRun) {
    fs.mkdirSync(ESC_GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(ESC_GENERATED_DIR, 'components.json'), JSON.stringify(compPayload, null, 2));
    fs.writeFileSync(path.join(ESC_GENERATED_DIR, 'flows.json'), JSON.stringify(flowPayload, null, 2));
    fs.writeFileSync(path.join(ESC_GENERATED_DIR, 'permissions.json'), JSON.stringify(permPayload, null, 2));
  }

  return { components: compPayload, flows: flowPayload, permissions: permPayload };
}

export function validateEscalationCatalog(dir = ESC_GENERATED_DIR) {
  const errors = [];
  for (const f of ['components.json', 'flows.json', 'permissions.json']) {
    if (!fs.existsSync(path.join(dir, f))) errors.push(`Arquivo ausente: ${f}`);
  }
  if (errors.length === 0) {
    const comps = JSON.parse(fs.readFileSync(path.join(dir, 'components.json'), 'utf8'));
    const missing = comps.components.filter((c) => !c.exists);
    if (missing.length > 0) {
      errors.push(`Componentes de Escalation ausentes no ZELLA: ${missing.map((m) => m.path).join(', ')}`);
    }
  }
  return { errors };
}

if (process.argv[1]?.endsWith('scan-escalation.mjs')) {
  if (process.argv.includes('--validate')) {
    const res = validateEscalationCatalog();
    if (res.errors.length > 0) {
      for (const e of res.errors) console.error(`[docs:escalation:validate] ERROR: ${e}`);
      process.exit(1);
    }
    console.log('[docs:escalation:validate] OK: catálogo da Central de Escalation íntegro.');
  } else {
    const { components, flows, permissions } = scanEscalationCenter();
    console.log(
      `[docs:escalation:scan] OK: ${components.components.length} componentes, ${flows.states.length} estados, ${permissions.permissions.length} permissões.`,
    );
  }
}
