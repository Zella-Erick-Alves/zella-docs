import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, resolveZellaSourcePath } from '../lib.mjs';

export const MOD_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'modularization');

const MODULARIZATION_SUBITEMS = [
  {
    id: 'imagens-sistema',
    name: 'Imagens do Sistema',
    menuCode: 'imgsys',
    webRoute: '/configuracao/imagens-sistema',
    webFeaturePath: 'WEB/src/app/features/configuracao/imagens-sistema',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Sistema/ImagensSistemaEndpoints.cs',
    apiBaseRoute: '/api/v1/ImagensSistema',
    scope: 'Global / Estabelecimento',
    claim: 'ImagensSistema',
    description: 'Personalização de logotipos, identidade visual e imagens carregadas no inicializador do WEB e em relatórios/tickets.',
    impactAreas: ['Layout/Shell WEB (app.config.ts)', 'Relatórios e Tickets de Impressão', 'Tela de Login'],
    escalationRelation: 'Indireta (identidade visual em e-mails/telas)',
  },
  {
    id: 'campo-complementar',
    name: 'Campos Complementares',
    menuCode: 'campcomp',
    webRoute: '/configuracao/campo-complementar',
    webFeaturePath: 'WEB/src/app/features/configuracao/campo-complementar',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Sistema/CamposComplementaresEndpoints.cs',
    apiBaseRoute: '/api/v1/CamposComplementares',
    scope: 'Global / Recurso',
    claim: 'CampoComplementar',
    description: 'Definição dinâmica de campos extras customizados por cliente/operação sem alteração de schema fixo.',
    impactAreas: ['Agendamentos', 'Ordens de Pesagem', 'Cadastros Operacionais'],
    escalationRelation: 'Nenhuma relação direta verificada',
  },
  {
    id: 'modelo-agendamento',
    name: 'Modelo de Agendamento',
    menuCode: 'modagt',
    webRoute: '/configuracao/modelo-agendamento',
    webFeaturePath: 'WEB/src/app/features/configuracao/modelo-agendamento',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Configuracao/ModeloAgendamentoEndpoints.cs',
    apiBaseRoute: '/api/v1/ModeloAgendamento',
    scope: 'Estabelecimento / Tipo de Operação',
    claim: 'ModeloAgendamento',
    description: 'Configuração modular dos campos, etapas e regras de preenchimento exibidos nos formulários de agendamento.',
    impactAreas: ['Agendamento Rodoviário', 'Autoatendimento', 'Validações de Criação de Agendamento'],
    escalationRelation: 'Indireta (eventos de agendamento podem disparar regras de Escalation)',
  },
  {
    id: 'cartoes-kanban',
    name: 'Modelo de Card (Cartões Kanban)',
    menuCode: 'cartoeskanban',
    webRoute: '/configuracao/cartoes-kanban',
    webFeaturePath: 'WEB/src/app/features/configuracao/cartoes-kanban',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Logistica/ConfiguracaoCardWorkflowEndpoints.cs',
    apiBaseRoute: '/api/v1/ConfiguracaoCardWorkflow',
    scope: 'Estabelecimento / Fluxo',
    claim: 'ConfiguracaoCardWorkflow',
    description: 'Configuração modular dos campos visíveis, ordenação e destaque visual nos cartões do Workflow/Kanban de pátio.',
    impactAreas: ['Workflow Kanban', 'Monitoramento de Pátio', 'Fluxo de Processo'],
    escalationRelation: 'Indireta (cards do Kanban exibem bloqueios/ocorrências que podem exigir Escalation)',
  },
  {
    id: 'funcionalidades-estabelecimento',
    name: 'Funcionalidades por Estabelecimento',
    menuCode: 'funcestab',
    webRoute: '/configuracao/funcionalidades-estabelecimento',
    webFeaturePath: 'WEB/src/app/features/configuracao/funcionalidades-estabelecimento',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Configuracao/FuncionalidadesEstabelecimentoEndpoints.cs',
    apiBaseRoute: '/api/v1/FuncionalidadesEstabelecimento',
    scope: 'Estabelecimento + Recurso + TipoOperacao + TipoFluxo + Material (hierárquico)',
    claim: 'FuncionalidadeEstabelecimento',
    description: 'Matriz central de feature flags operacionais por estabelecimento (14+ flags) que habilitam ou bloqueiam validações de pesagem, divergência, autoatendimento, OCR, PIMS e integrações.',
    impactAreas: ['Agendamento', 'Balança / Ordem de Pesagem', 'Autoatendimento', 'PIMS / Unidades de Medida', 'Validações de Handlers'],
    escalationRelation: 'Direta/Condicional — controla validações de divergência/tolerância que originam eventos de Escalation na balança',
  },
  {
    id: 'central-integracoes',
    name: 'Central de Integrações',
    menuCode: 'centralintegracoes',
    webRoute: '/configuracao/central-integracoes',
    webFeaturePath: 'WEB/src/app/features/configuracao/central-integracoes',
    apiEndpointPath: 'API/SmartZ.API/Endpoints/Configuracao/CentralIntegracoesEndpoints.cs',
    apiBaseRoute: '/api/v1/CentralIntegracoes',
    scope: 'Estabelecimento / Integração',
    claim: 'CentralIntegracoes',
    description: 'Painel modular de habilitação, parametrização e status das integrações externas por estabelecimento (SAP, Rumo, São Martinho, Blip, OCR, ZIO, etc.).',
    impactAreas: ['Workers de Outbox/Integração', 'Clientes HTTP Externos', 'Logs de Integração'],
    escalationRelation: 'Indireta — habilita integrações e canais externos usados pela Mensageria/Escalation',
  },
];

function walkFiles(dir, ext, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['bin', 'obj', 'node_modules', '.git', 'dist'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(full, ext, out);
    else if (e.name.endsWith(ext)) out.push(full);
  }
  return out;
}

export function scanModularization(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();
  const menuPath = path.join(zellaRoot, 'WEB', 'src', 'app', 'shared', 'layout', 'app.menu.service.ts');
  const menuContent = fs.existsSync(menuPath) ? fs.readFileSync(menuPath, 'utf8') : '';

  const items = MODULARIZATION_SUBITEMS.map((item) => {
    const webDir = path.join(zellaRoot, item.webFeaturePath);
    const apiFile = path.join(zellaRoot, item.apiEndpointPath);
    const webExists = fs.existsSync(webDir);
    const apiExists = fs.existsSync(apiFile);
    const inMenu = menuContent.includes(item.webRoute);

    let apiRoutes = [];
    if (apiExists) {
      const raw = fs.readFileSync(apiFile, 'utf8');
      const mRegex = /Map(Get|Post|Put|Delete|Patch)\(\s*"([^"]*)"/g;
      let m;
      while ((m = mRegex.exec(raw)) !== null) {
        apiRoutes.push(`${m[1].toUpperCase()} ${item.apiBaseRoute}${m[2]}`);
      }
    }

    const webTests = webExists
      ? walkFiles(webDir, '.spec.ts').map((p) => path.relative(zellaRoot, p).replace(/\\/g, '/'))
      : [];

    return {
      ...item,
      verifiedInMenu: inMenu,
      verifiedWeb: webExists,
      verifiedApi: apiExists,
      apiRoutes,
      webTests,
      status: inMenu && webExists && apiExists ? 'verified' : 'partial',
    };
  });

  // Scan consumers of FuncionalidadesEstabelecimento in API Application
  const appFiles = walkFiles(path.join(zellaRoot, 'API', 'SmartZ.Application'), '.cs');
  const consumers = [];
  for (const f of appFiles) {
    const raw = fs.readFileSync(f, 'utf8');
    if (/FuncionalidadeEstabelecimento|IFuncionalidadesEstabelecimento|CentralIntegracoes/i.test(raw)) {
      const rel = path.relative(zellaRoot, f).replace(/\\/g, '/');
      consumers.push({
        file: rel,
        layer: 'API/Application',
        mechanism: raw.includes('CentralIntegracoes') ? 'CentralIntegracoes' : 'FuncionalidadesEstabelecimento',
      });
    }
  }

  const catalog = {
    generatedAt: new Date().toISOString(),
    menuSource: 'WEB/src/app/shared/layout/app.menu.service.ts',
    menuLabel: 'Configuração → Modularização',
    items,
    summary: {
      totalSubmenus: items.length,
      verifiedCount: items.filter((i) => i.status === 'verified').length,
      totalApiRoutes: items.reduce((acc, i) => acc + i.apiRoutes.length, 0),
      apiConsumerCount: consumers.length,
    },
  };

  const consumersPayload = {
    generatedAt: new Date().toISOString(),
    consumers: consumers.sort((a, b) => a.file.localeCompare(b.file)),
  };

  if (!options.dryRun) {
    fs.mkdirSync(MOD_GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(MOD_GENERATED_DIR, 'settings-catalog.json'), JSON.stringify(catalog, null, 2));
    fs.writeFileSync(path.join(MOD_GENERATED_DIR, 'consumers.json'), JSON.stringify(consumersPayload, null, 2));
  }

  return { catalog, consumers: consumersPayload };
}

export function validateModularizationCatalog(dir = MOD_GENERATED_DIR) {
  const errors = [];
  for (const file of ['settings-catalog.json', 'consumers.json']) {
    if (!fs.existsSync(path.join(dir, file))) errors.push(`Arquivo ausente: ${file}`);
  }
  if (errors.length === 0) {
    const cat = JSON.parse(fs.readFileSync(path.join(dir, 'settings-catalog.json'), 'utf8'));
    if (!Array.isArray(cat.items) || cat.items.length < 6) {
      errors.push('Catálogo de Modularização incompleto (esperados 6 subitens do menu real).');
    }
  }
  return { errors };
}

if (process.argv[1]?.endsWith('scan-modularization.mjs')) {
  if (process.argv.includes('--validate')) {
    const res = validateModularizationCatalog();
    if (res.errors.length > 0) {
      for (const e of res.errors) console.error(`[docs:modules:validate] ERROR: ${e}`);
      process.exit(1);
    }
    console.log('[docs:modules:validate] OK: catálogo de Modularização consistente.');
  } else {
    const { catalog } = scanModularization();
    console.log(
      `[docs:modules:scan] OK: ${catalog.summary.totalSubmenus} subitens de Modularização (${catalog.summary.totalApiRoutes} rotas API, ${catalog.summary.apiConsumerCount} consumidores Application).`,
    );
  }
}
