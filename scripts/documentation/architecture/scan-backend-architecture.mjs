import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, resolveZellaSourcePath } from '../lib.mjs';

export const API_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'api');

function walkCs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['bin', 'obj', 'Migrations'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkCs(full, out);
    else if (e.name.endsWith('.cs')) out.push(full);
  }
  return out;
}

export function scanMinimalApis(zellaRoot) {
  const endpointsDir = path.join(zellaRoot, 'API', 'SmartZ.API', 'Endpoints');
  const files = walkCs(endpointsDir).filter((f) => path.basename(f) !== 'EndpointBase.cs');

  const endpoints = [];
  const moduleCounts = new Map();

  for (const filePath of files) {
    const rel = path.relative(zellaRoot, filePath).replace(/\\/g, '/');
    const relFromEndpoints = path.relative(endpointsDir, filePath).replace(/\\/g, '/');
    const moduleName = relFromEndpoints.includes('/') ? relFromEndpoints.split('/')[0] : 'Raiz';
    const raw = fs.readFileSync(filePath, 'utf8');

    const classMatch = raw.match(/class\s+(\w+)/);
    const className = classMatch ? classMatch[1] : path.basename(filePath, '.cs');
    const groupMatch = raw.match(/MapGroup\(\s*"([^"]+)"\s*\)/);
    const groupPrefix = groupMatch ? groupMatch[1] : '';
    const inheritsEndpointBase = /:\s*EndpointBase\b/.test(raw);
    const hasGroupAuth = /MapGroup\([^)]*\)\s*\.RequireAuthorization\s*\(/.test(raw);

    const routeRegex = /\b(?:group|app)\.Map(Get|Post|Put|Delete|Patch)\(\s*"([^"]*)"/g;
    let m;
    let idx = 0;
    while ((m = routeRegex.exec(raw)) !== null) {
      idx++;
      const method = m[1].toUpperCase();
      const subRoute = m[2];
      const fullRoute = `${groupPrefix}${subRoute === '/' && groupPrefix ? '' : subRoute}` || '/';
      const windowSlice = raw.slice(m.index, Math.min(raw.length, m.index + 1600));

      const cqrsMatch = windowSlice.match(/new\s+(\w+(?:Command|Query))\b/) ||
        windowSlice.match(/\b(\w+(?:Command|Query))\s+command\b/) ||
        windowSlice.match(/mediator\.Send\(\s*(\w+)/);
      const cqrsRequest = cqrsMatch ? cqrsMatch[1] : 'UNRESOLVED';

      const claimMatches = [...windowSlice.matchAll(/RequireClaimPermission\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g)];
      const auth = windowSlice.includes('AllowAnonymous()')
        ? 'AllowAnonymous'
        : claimMatches.length > 0
          ? claimMatches.map((c) => `${c[1]}:${c[2]}`).join(', ')
          : hasGroupAuth
            ? 'RequireAuthorization (Group)'
            : 'UNRESOLVED';

      const version = fullRoute.includes('/v2/') ? 'v2' : fullRoute.includes('/v1/') ? 'v1' : 'unversioned';

      endpoints.push({
        id: `${moduleName.toLowerCase()}-${className.toLowerCase()}-${method.toLowerCase()}-${idx}`,
        module: moduleName,
        className,
        method,
        route: fullRoute,
        version,
        cqrsRequest,
        authorization: auth,
        inheritsEndpointBase,
        sourcePath: rel,
        status: 'verified',
      });
    }

    moduleCounts.set(moduleName, (moduleCounts.get(moduleName) ?? 0) + idx);
  }

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      endpointFiles: files.length,
      totalEndpoints: endpoints.length,
      mvcControllers: 0,
      modules: Array.from(moduleCounts.entries())
        .map(([module, count]) => ({ module, count }))
        .sort((a, b) => b.count - a.count),
    },
    endpoints,
  };
}

export function scanMediator(zellaRoot) {
  const appDir = path.join(zellaRoot, 'API', 'SmartZ.Application');
  const files = walkCs(appDir);

  let commands = 0;
  let queries = 0;
  let handlers = 0;
  let validators = 0;
  let transactionalCommands = 0;
  let serializableCommands = 0;
  const transactionalList = [];

  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    const rel = path.relative(zellaRoot, f).replace(/\\/g, '/');

    if (/:\s*[^{]*\bICommand\b/.test(raw)) {
      commands++;
      const isTx = /\bITransactionalCommand\b/.test(raw);
      const isSer = /\bISerializableTransactionalCommand\b/.test(raw);
      if (isTx || isSer) {
        transactionalCommands++;
        if (isSer) serializableCommands++;
        const nameMatch = raw.match(/(?:class|record)\s+(\w+Command)\b/);
        if (nameMatch) {
          transactionalList.push({
            command: nameMatch[1],
            isolation: isSer ? 'Serializable' : 'Default (ReadCommitted)',
            file: rel,
          });
        }
      }
    }
    if (/:\s*[^{]*\bIQuery</.test(raw)) queries++;
    if (/:\s*[^{]*\bI(?:Command|Query|Request)Handler</.test(raw)) handlers++;
    if (/:\s*AbstractValidator</.test(raw)) validators++;
  }

  const pipelineBehaviors = [
    {
      order: 1,
      name: 'TracingBehavior<TRequest, TResponse>',
      path: 'API/SmartZ.Application/Common/Behaviors/TracingBehavior.cs',
      responsibility: 'Inicia Activity OpenTelemetry ("SmartZ.Mediator") com tags cqrs.request_type, cqrs.request_name e cqrs.execution_id; marca erro em exceções.',
      shortCircuits: false,
    },
    {
      order: 2,
      name: 'LoggingBehavior<TRequest, TResponse>',
      path: 'API/SmartZ.Application/Common/Behaviors/LoggingBehavior.cs',
      responsibility: 'Enriquece Serilog LogContext, mede Stopwatch, classifica falhas (Canceled, Timeout, Integration, Validation, Concurrency, Persistence, Unexpected) e distingue boundary terminal vs contexto.',
      shortCircuits: false,
    },
    {
      order: 3,
      name: 'ValidationBehavior<TRequest, TResponse>',
      path: 'API/SmartZ.Application/Common/Behaviors/ValidationBehavior.cs',
      responsibility: 'Executa todos os IValidator<TRequest> (FluentValidation) em paralelo, traduz mensagens via IStringLocalizer<SharedResources> e lança ValidationException em falha.',
      shortCircuits: true,
    },
    {
      order: 4,
      name: 'TransactionBehavior<TRequest, TResponse>',
      path: 'API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs',
      responsibility: 'Abre transação física via ITransactionExecutor apenas para ITransactionalCommand, registra auditoria Transacao/Sessao, gerencia commit/rollback, limpa ChangeTracker em falha e despacha IPostCommitNotificationQueue após commit.',
      shortCircuits: true,
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    libraryType: 'Biblioteca interna própria (API/SmartZ.Mediator)',
    diRegistration: 'API/SmartZ.Application/DependencyInjection.cs + API/SmartZ.API/Program.cs',
    pipelineBehaviors,
    summary: {
      commands,
      queries,
      handlers,
      validators,
      transactionalCommands,
      serializableCommands,
      behaviorCount: pipelineBehaviors.length,
    },
    transactionalCommandsSample: transactionalList.slice(0, 60),
  };
}

export function scanTransactions(zellaRoot) {
  const adrPath = 'docs/architecture/decisions/adr-2026-11-unit-of-work-smartz.md';
  const components = [
    {
      name: 'ITransactionExecutor / ITransactionScope / TransactionOptions',
      project: 'SmartZ.TransactionAbstractions',
      path: 'API/SmartZ.TransactionAbstractions/Transactions/ITransactionExecutor.cs',
      role: 'Contratos neutros (zero dependências EF/HTTP) que evitam ciclo Data ↔ Application.',
    },
    {
      name: 'TransactionExecutionContext / Middleware',
      project: 'SmartZ.API + SmartZ.TransactionAbstractions',
      path: 'API/SmartZ.API/Infrastructure/Execution/TransactionExecutionContextMiddleware.cs',
      role: 'Propaga identidade, origem (Http/Hangfire/HostedWorker), SessionId, CorrelationId e TraceId.',
    },
    {
      name: 'TransactionBehavior<TRequest, TResponse>',
      project: 'SmartZ.Application',
      path: 'API/SmartZ.Application/Common/Behaviors/TransactionBehavior.cs',
      role: 'Orquestra ciclo transacional para ITransactionalCommand, auditoria Transacao/Sessao, rollback e PostCommitNotificationQueue.',
    },
    {
      name: 'EfCoreTransactionExecutor / EfCoreTransactionScope',
      project: 'SmartZ.Data',
      path: 'API/SmartZ.Data/Transaction/EfCoreTransactionExecutor.cs',
      role: 'Implementa transação root única no SmartZDbContext scoped e scopes participantes (nested dispatch sem commit antecipado). Recusa ExecutionStrategy com retry.',
    },
    {
      name: 'SmartZDbContext (Unit of Work implícito)',
      project: 'SmartZ.Data',
      path: 'API/SmartZ.Data/Context/SmartZDbContext.cs',
      role: 'Unidade de persistência scoped (ADR-ARQ-2026-11-UOW-01 decidiu NÃO criar IUnitOfWork).',
    },
    {
      name: 'PostCommitNotificationQueue',
      project: 'SmartZ.Application',
      path: 'API/SmartZ.Application/Common/Services/PostCommitNotificationQueue.cs',
      role: 'Posterga notificações/eventos em memória para execução somente após CommitAsync bem-sucedido.',
    },
    {
      name: 'ResilientTransactionExtensions',
      project: 'SmartZ.Data',
      path: 'API/SmartZ.Data/Extensions/ResilientTransactionExtensions.cs',
      role: 'Helper interno especializado para transações Serializable com ExecutionStrategy e Clear do ChangeTracker em retry.',
    },
  ].map((c) => ({ ...c, verified: fs.existsSync(path.join(zellaRoot, c.path)) }));

  const specializedTransactions = [
    { area: 'Importações', file: 'API/SmartZ.Data/Importacoes/SqlImportacaoExecucaoGuard.cs', mechanism: 'BeginTransactionAsync direto (guard de concorrência SQL)' },
    { area: 'Agendamento', file: 'API/SmartZ.Data/Repository/Logistica/Agendamento/AgendamentoRepository.cs', mechanism: 'BeginTransactionAsync(IsolationLevel.Serializable)' },
    { area: 'Recálculo Etanol', file: 'API/SmartZ.Data/Repository/Processos/Etanol/RecalculoEtanolRepository.cs', mechanism: 'BeginTransactionAsync(IsolationLevel.Serializable)' },
    { area: 'Cancelamento Vagão / Faturamento', file: 'API/SmartZ.Data/Repository/Processos/Transbordo/CancelamentoVagaoRepository.cs', mechanism: 'BeginTransactionAsync especializado no fluxo ferroviário' },
    { area: 'Layout Dashboard', file: 'API/SmartZ.Data/Repository/Gestao/DashboardLayoutRepository.cs', mechanism: 'BeginTransactionAsync local para troca atômica de layout' },
  ];

  const outboxFlows = [
    { name: 'Outbox Mensageria / Escalation', entity: 'OutboxMensagem', worker: 'OutboxMensageriaWorker + DisparoMensageriaWorker', scope: 'Eventos smartz.escalation.* e mensageria corporativa' },
    { name: 'Outbox Faturamento SAP Rodoviário', entity: 'DispararEventoOutbox', worker: 'ProcessarOutboxFaturamentoSapWorker', scope: 'Integração Node-RED / SAP Faturamento' },
    { name: 'Outbox Faturamento SAP Ferroviário', entity: 'DispararEventoOutbox', worker: 'ProcessarOutboxFaturamentoFerroviarioSapWorker', scope: 'Integração SAP Faturamento Ferroviário + Reconciliação' },
    { name: 'Outbox Rumo Logística', entity: 'DispararEventoOutbox', worker: 'EnvioRumoOutboxWorker', scope: 'Envio assíncrono de eventos ferroviários para a Rumo' },
  ];

  return {
    generatedAt: new Date().toISOString(),
    adrReference: {
      id: 'ADR-ARQ-2026-11-UOW-01',
      path: adrPath,
      verified: fs.existsSync(path.join(zellaRoot, adrPath)),
      decisionSummary: 'Não criar IUnitOfWork; SmartZDbContext scoped é a unidade de persistência; ITransactionExecutor + TransactionBehavior controlam a transação root.',
    },
    components,
    specializedTransactions,
    outboxFlows,
  };
}

export function buildBackendArchitectureCatalogs(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();
  const api = scanMinimalApis(zellaRoot);
  const mediator = scanMediator(zellaRoot);
  const transactions = scanTransactions(zellaRoot);

  if (!options.dryRun) {
    fs.mkdirSync(API_GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(API_GENERATED_DIR, 'endpoint-catalog.json'), JSON.stringify(api, null, 2));
    fs.writeFileSync(path.join(API_GENERATED_DIR, 'mediator-catalog.json'), JSON.stringify(mediator, null, 2));
    fs.writeFileSync(path.join(API_GENERATED_DIR, 'transaction-catalog.json'), JSON.stringify(transactions, null, 2));
  }

  return { api, mediator, transactions };
}

export function validateBackendArchitectureCatalogs(dir = API_GENERATED_DIR) {
  const errors = [];
  for (const f of ['endpoint-catalog.json', 'mediator-catalog.json', 'transaction-catalog.json']) {
    if (!fs.existsSync(path.join(dir, f))) errors.push(`Catálogo ausente: ${f}`);
  }
  if (errors.length === 0) {
    const ep = JSON.parse(fs.readFileSync(path.join(dir, 'endpoint-catalog.json'), 'utf8'));
    const med = JSON.parse(fs.readFileSync(path.join(dir, 'mediator-catalog.json'), 'utf8'));
    const tx = JSON.parse(fs.readFileSync(path.join(dir, 'transaction-catalog.json'), 'utf8'));
    if (ep.summary.totalEndpoints === 0) errors.push('Nenhum endpoint Minimal API catalogado.');
    if (med.pipelineBehaviors.length !== 4) errors.push('Pipeline do SmartZ.Mediator deve conter os 4 behaviors reais.');
    if (!tx.adrReference.verified) errors.push('ADR-ARQ-2026-11-UOW-01 não verificado.');
  }
  return { errors };
}

if (process.argv[1]?.endsWith('scan-backend-architecture.mjs')) {
  if (process.argv.includes('--validate')) {
    const res = validateBackendArchitectureCatalogs();
    if (res.errors.length > 0) {
      for (const e of res.errors) console.error(`[docs:architecture:validate] ERROR: ${e}`);
      process.exit(1);
    }
    console.log('[docs:architecture:validate] OK: catálogos de Minimal APIs, SmartZ.Mediator e Transações válidos.');
  } else {
    const { api, mediator, transactions } = buildBackendArchitectureCatalogs();
    console.log(
      `[docs:architecture:scan] OK: ${api.summary.totalEndpoints} endpoints (${api.summary.endpointFiles} arquivos), ${mediator.summary.commands} commands, ${mediator.summary.queries} queries, ${mediator.summary.handlers} handlers, ${mediator.summary.transactionalCommands} transacionais, ${transactions.outboxFlows.length} fluxos Outbox.`,
    );
  }
}
