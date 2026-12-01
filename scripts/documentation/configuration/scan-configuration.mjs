import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, detectSecrets, resolveZellaSourcePath } from '../lib.mjs';

export const CONFIG_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'configuration');

const SECRET_KEY_PATTERN =
  /(password|senha|secret|chave|apikey|api_key|token|authorization|ivtdes|consumerkey|connectionstring|defaultconnection|oracleconnection|licensekey)/i;

function classifySensitivity(keyPath) {
  return SECRET_KEY_PATTERN.test(keyPath) ? 'sensitive' : 'public';
}

function classifyApiCategory(topKey) {
  const map = {
    ConnectionStrings: 'Banco de Dados',
    TipoBanco: 'Banco de Dados',
    DefaultSchema: 'Banco de Dados',
    AuthenticationSettings: 'Autenticação e JWT',
    Cors: 'CORS e Rede',
    SignalRCorsUrl: 'SignalR',
    AllowedHosts: 'Aplicação',
    Logging: 'Observabilidade e Logs',
    Serilog: 'Observabilidade e Logs',
    SerilogSinkOptions: 'Observabilidade e Logs',
    SerilogColumnOptions: 'Observabilidade e Logs',
    LogsSmartz: 'Observabilidade e Logs',
    Aspire: 'Observabilidade e Logs',
    Importacoes: 'Hangfire e Importações',
    EmailSettings: 'E-mail e Mensageria',
    SMTP: 'E-mail e Mensageria',
    Blip: 'Integrações Externas',
    Integracao: 'Integrações Externas',
    IntegraSAP: 'Integrações Externas',
    HashIntegracao: 'Integrações Externas',
    DataValid: 'Integrações Externas',
    ZIO: 'Integrações Externas',
    Checklist: 'Integrações Externas',
    ExtApi: 'Integrações Externas',
    UrlControladorBalanca: 'Dispositivos e Balança',
    Zeca: 'IA e Autoatendimento',
    Autoatendimento: 'IA e Autoatendimento',
    DocumentOcr: 'IA e Autoatendimento',
    Criptografia: 'Criptografia e Segurança',
    CriptografiaDocumento: 'Criptografia e Segurança',
    TDES: 'Criptografia e Segurança',
    SenhaExpiracao: 'Segurança e Identidade',
  };
  return map[topKey] ?? 'Aplicação';
}

function flattenJsonKeys(obj, prefix = '', out = []) {
  if (obj === null || obj === undefined) {
    out.push({ key: prefix, type: 'null' });
    return out;
  }
  if (Array.isArray(obj)) {
    out.push({ key: prefix, type: 'array' });
    return out;
  }
  if (typeof obj === 'object') {
    const entries = Object.entries(obj);
    if (entries.length === 0 && prefix) {
      out.push({ key: prefix, type: 'object' });
      return out;
    }
    for (const [k, v] of entries) {
      const next = prefix ? `${prefix}:${k}` : k;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        flattenJsonKeys(v, next, out);
      } else {
        out.push({ key: next, type: Array.isArray(v) ? 'array' : typeof v });
      }
    }
    return out;
  }
  out.push({ key: prefix, type: typeof obj });
  return out;
}

function walkFiles(dir, extFilter, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['bin', 'obj', 'node_modules', '.git', 'dist', 'Migrations'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, extFilter, out);
    } else if (extFilter(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

export function scanWebEnvironments(zellaRoot) {
  const webRoot = path.join(zellaRoot, 'WEB');
  const envDir = path.join(webRoot, 'src', 'environments');
  const angularJsonPath = path.join(webRoot, 'angular.json');

  const files = fs.existsSync(envDir)
    ? fs.readdirSync(envDir).filter((f) => f.endsWith('.ts')).sort()
    : [];

  // Parse environment.common.ts top-level keys
  const commonPath = path.join(envDir, 'environment.common.ts');
  const commonContent = fs.existsSync(commonPath) ? fs.readFileSync(commonPath, 'utf8') : '';
  const commonKeys = [];
  const keyRegex = /^\s{2}([a-zA-Z0-9_]+)\s*:/gm;
  let m;
  while ((m = keyRegex.exec(commonContent)) !== null) {
    commonKeys.push(m[1]);
  }

  // Parse overrides in each environment.*.ts
  const envFiles = {};
  for (const file of files) {
    if (file === 'environment-type.ts' || file === 'environment.common.ts') continue;
    const raw = fs.readFileSync(path.join(envDir, file), 'utf8');
    const overrides = [];
    const ovRegex = /^\s{2}([a-zA-Z0-9_]+)\s*:/gm;
    let om;
    while ((om = ovRegex.exec(raw)) !== null) {
      overrides.push(om[1]);
    }
    envFiles[file] = {
      file: `WEB/src/environments/${file}`,
      overriddenKeys: overrides,
    };
  }

  // Parse angular.json configurations
  const buildConfigurations = [];
  if (fs.existsSync(angularJsonPath)) {
    const ng = JSON.parse(fs.readFileSync(angularJsonPath, 'utf8'));
    const proj = Object.values(ng.projects ?? {})[0];
    const configs = proj?.architect?.build?.configurations ?? {};
    for (const [name, cfg] of Object.entries(configs)) {
      buildConfigurations.push({
        name,
        fileReplacements: (cfg.fileReplacements ?? []).map((r) => ({
          replace: r.replace,
          with: r.with,
        })),
        optimization: Boolean(cfg.optimization),
        sourceMap: Boolean(cfg.sourceMap),
      });
    }
  }

  // Find consumers of environment.<key> across WEB/src/app
  const appFiles = walkFiles(path.join(webRoot, 'src', 'app'), (n) => n.endsWith('.ts') && !n.endsWith('.spec.ts'));
  const consumerMap = new Map();
  for (const key of commonKeys) consumerMap.set(key, new Set());
  for (const filePath of appFiles) {
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.includes('environment')) continue;
    const rel = path.relative(zellaRoot, filePath).replace(/\\/g, '/');
    const useRegex = /\benvironment\.([a-zA-Z0-9_]+)/g;
    let um;
    while ((um = useRegex.exec(raw)) !== null) {
      const k = um[1];
      if (!consumerMap.has(k)) consumerMap.set(k, new Set());
      consumerMap.get(k).add(rel);
    }
  }

  const keyResponsibilities = {
    esriApiKey: { type: 'string', responsibility: 'Chave de API ArcGIS/Esri para mapas georreferenciados', sample: '<REDACTED_ESRI_KEY>' },
    environmentName: { type: 'EnvironmentType', responsibility: 'Identificador enumerado do ambiente ativo (Common/Debug/Development/Production/Staging)', sample: 'EnvironmentType.Staging' },
    urlAPI: { type: 'string', responsibility: 'URL base da SmartZ.API consumida por HttpClient e SignalR', sample: 'https://api.<ambiente>.zella.local' },
    entra: { type: 'object', responsibility: 'Configuração Microsoft Entra ID (clientId, tenantId, apiScope) para SSO', sample: '{ clientId, tenantId, apiScope }' },
    production: { type: 'boolean', responsibility: 'Flag booleana de build de produção (atenção: permanece false se não sobrescrita em prod)', sample: 'false' },
    chaveTDES: { type: 'string', responsibility: 'Chave TripleDES legada embutida no bundle (risco de exposição client-side)', sample: '<REDACTED_TDES_KEY>' },
    ivTDES: { type: 'string', responsibility: 'Vetor de inicialização TripleDES legado embutido no bundle', sample: '<REDACTED_TDES_IV>' },
    modoAutenticacao: { type: 'number', responsibility: 'Modo de autenticação do portal (1 = Debug/Local, 3 = Padrão/Cookie+JWT)', sample: '3' },
    urlBalanca: { type: 'string', responsibility: 'Endpoint HTTP local/rede do controlador de balança', sample: 'http://<host-balanca>:5000' },
    iaZeca: { type: 'string', responsibility: 'URL base do serviço de IA ZECA', sample: 'https://zeca.<ambiente>.zella.local' },
    logoCliente: { type: 'string', responsibility: 'Logo padrão em Base64 (data:image/png) usada como fallback visual', sample: 'data:image/png;base64,...' },
    paletaCores: { type: 'object', responsibility: 'Paleta de cores lida em runtime via CSS custom properties (--cor-*)', sample: '{ azul, azulmedio, ... }' },
  };

  const keys = commonKeys.map((key) => {
    const meta = keyResponsibilities[key] ?? {
      type: 'string',
      responsibility: `Rota relativa base do recurso "${key}" na API (/api/v1/${key})`,
      sample: `/api/v1/${key}`,
    };
    const consumers = Array.from(consumerMap.get(key) ?? []).sort();
    const overriddenIn = Object.entries(envFiles)
      .filter(([, info]) => info.overriddenKeys.includes(key))
      .map(([fname]) => fname);

    return {
      id: `web:${key}`,
      key,
      type: meta.type,
      origin: 'WEB/src/environments/environment.common.ts',
      delivery: key === 'paletaCores' ? 'runtime-css' : 'build-time',
      sensitivity: classifySensitivity(key),
      required: ['urlAPI', 'environmentName', 'modoAutenticacao'].includes(key) ? 'sim' : 'condicional',
      responsibility: meta.responsibility,
      sampleValue: meta.sample,
      overriddenIn,
      consumerCount: consumers.length,
      consumers: consumers.slice(0, 15),
      status: consumers.length > 0 ? 'verified' : 'unused-candidate',
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    sourceFiles: files.map((f) => `WEB/src/environments/${f}`),
    buildConfigurations,
    environmentFiles: envFiles,
    keys,
    summary: {
      totalKeys: keys.length,
      sensitiveKeysInBundle: keys.filter((k) => k.sensitivity === 'sensitive').map((k) => k.key),
      unusedCandidateKeys: keys.filter((k) => k.consumerCount === 0).map((k) => k.key),
      buildConfigCount: buildConfigurations.length,
    },
  };
}

export function scanApiConfigurations(zellaRoot) {
  const apiDir = path.join(zellaRoot, 'API', 'SmartZ.API');
  const envNames = [
    { name: 'Base', file: 'appsettings.json' },
    { name: 'Development', file: 'appsettings.Development.json' },
    { name: 'Staging', file: 'appsettings.Staging.json' },
    { name: 'Production', file: 'appsettings.Production.json' },
  ];

  const keyMap = new Map();
  const presentFiles = [];

  for (const env of envNames) {
    const full = path.join(apiDir, env.file);
    if (!fs.existsSync(full)) continue;
    presentFiles.push(`API/SmartZ.API/${env.file}`);
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    const flat = flattenJsonKeys(parsed);
    for (const item of flat) {
      if (!keyMap.has(item.key)) {
        const topSection = item.key.split(':')[0];
        keyMap.set(item.key, {
          id: `api:${item.key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          key: item.key,
          section: topSection,
          category: classifyApiCategory(topSection),
          type: item.type,
          sensitivity: classifySensitivity(item.key),
          environments: [],
          sampleValue: classifySensitivity(item.key) === 'sensitive' ? '<REDACTED_SECRET>' : `<${item.type}>`,
        });
      }
      keyMap.get(item.key).environments.push(env.name);
    }
  }

  // Scan Options / Settings classes in API
  const csFiles = walkFiles(path.join(zellaRoot, 'API'), (n) => n.endsWith('.cs'));
  const optionsClasses = [];
  for (const filePath of csFiles) {
    const rel = path.relative(zellaRoot, filePath).replace(/\\/g, '/');
    if (rel.startsWith('API/Tests/')) continue;
    const base = path.basename(filePath);
    if (!/(Options|Settings)\.cs$/.test(base)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    const classMatch = raw.match(/class\s+(\w+(?:Options|Settings))/);
    const sectionMatch = raw.match(/Section(?:Name)?\s*=\s*"([^"]+)"/);
    const hasValidation = /ValidateDataAnnotations|ValidateOnStart|\.Validate\(/i.test(raw);
    optionsClasses.push({
      className: classMatch ? classMatch[1] : base.replace('.cs', ''),
      section: sectionMatch ? sectionMatch[1] : null,
      file: rel,
      hasInlineValidation: hasValidation,
    });
  }

  const keys = Array.from(keyMap.values()).sort((a, b) => a.key.localeCompare(b.key));
  const sensitiveKeys = keys.filter((k) => k.sensitivity === 'sensitive');
  const envDivergences = keys
    .filter((k) => k.environments.length < presentFiles.length && !k.environments.includes('Base'))
    .map((k) => ({
      key: k.key,
      section: k.section,
      presentIn: k.environments,
      missingFrom: envNames.map((e) => e.name).filter((n) => !k.environments.includes(n)),
    }));

  return {
    generatedAt: new Date().toISOString(),
    sourceFiles: presentFiles,
    precedenceOrder: [
      '1. appsettings.json (base)',
      '2. appsettings.{ASPNETCORE_ENVIRONMENT}.json (Development / Staging / Production)',
      '3. User Secrets (somente em Development, quando configurado)',
      '4. Variáveis de ambiente (ASPNETCORE_* / DOTNET_* / prefixo duplo __)',
      '5. Argumentos de linha de comando (args)',
      '6. Override em memória no Program.cs (Serilog:WriteTo MSSqlServer connectionString resolution)',
    ],
    keys,
    optionsClasses: optionsClasses.sort((a, b) => a.className.localeCompare(b.className)),
    envDivergences,
    summary: {
      totalKeys: keys.length,
      sensitiveKeyCount: sensitiveKeys.length,
      optionsClassCount: optionsClasses.length,
      envDivergenceCount: envDivergences.length,
    },
  };
}

export function buildConfigurationCatalog(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();
  const web = scanWebEnvironments(zellaRoot);
  const api = scanApiConfigurations(zellaRoot);

  const matrix = [
    {
      environment: 'Development / Debug',
      webConfig: 'development / debug (environment.debug.ts)',
      apiConfig: 'appsettings.Development.json + launchSettings.json',
      database: 'SQL Server local (ou Oracle via TipoBanco=oracle)',
      authMode: 'modoAutenticacao = 1 (Debug) / JWT Cookie HttpOnly',
      observability: 'Serilog Console + SQL Sink + Aspire CaptureHttpBodies',
      notes: 'sourceMap=true, optimization=false no WEB; Swagger/Scalar habilitados na API.',
    },
    {
      environment: 'Staging (stg)',
      webConfig: 'stg (environment.stg.ts)',
      apiConfig: 'appsettings.Staging.json',
      database: 'SQL Server Staging (DefaultConnection)',
      authMode: 'modoAutenticacao = 3 / JWT + MFA TOTP',
      observability: 'Serilog + OpenTelemetry + DocumentOcr habilitado em Staging',
      notes: 'optimization=true, sourceMap=false no WEB; DocumentOcr presente apenas em Staging.',
    },
    {
      environment: 'Production (prod)',
      webConfig: 'production / prod (environment.prod.ts)',
      apiConfig: 'appsettings.Production.json + Env Vars',
      database: 'SQL Server Produção (DefaultConnection)',
      authMode: 'modoAutenticacao = 3 / JWT + MFA + Rate Limiting',
      observability: 'Serilog + OpenTelemetry + HealthChecks /health',
      notes: 'ATENÇÃO: environment.prod.ts não sobrescreve production: true (herda false de common).',
    },
  ];

  if (!options.dryRun) {
    fs.mkdirSync(CONFIG_GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(CONFIG_GENERATED_DIR, 'web-environments.json'), JSON.stringify(web, null, 2));
    fs.writeFileSync(path.join(CONFIG_GENERATED_DIR, 'api-configurations.json'), JSON.stringify(api, null, 2));
    fs.writeFileSync(
      path.join(CONFIG_GENERATED_DIR, 'configuration-matrix.json'),
      JSON.stringify({ generatedAt: new Date().toISOString(), matrix }, null, 2),
    );
  }

  return { web, api, matrix };
}

export function validateConfigurationCatalog(dir = CONFIG_GENERATED_DIR) {
  const errors = [];
  const warnings = [];
  const requiredFiles = ['web-environments.json', 'api-configurations.json', 'configuration-matrix.json'];

  for (const file of requiredFiles) {
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) {
      errors.push(`Catálogo ausente: ${file}`);
      continue;
    }
    const raw = fs.readFileSync(full, 'utf8');
    for (const leak of detectSecrets(raw)) {
      errors.push(`Possível segredo exposto em ${file}: ${leak}`);
    }
  }

  if (errors.length === 0) {
    const web = JSON.parse(fs.readFileSync(path.join(dir, 'web-environments.json'), 'utf8'));
    const api = JSON.parse(fs.readFileSync(path.join(dir, 'api-configurations.json'), 'utf8'));
    if (web.keys.length === 0) errors.push('Nenhuma chave de environment WEB catalogada.');
    if (api.keys.length === 0) errors.push('Nenhuma chave de appsettings API catalogada.');
    if (web.summary.sensitiveKeysInBundle.length > 0) {
      warnings.push(
        `Chaves sensíveis detectadas no bundle WEB (${web.summary.sensitiveKeysInBundle.join(', ')}) — documentadas como risco.`,
      );
    }
  }

  return { errors, warnings };
}

if (process.argv[1]?.endsWith('scan-configuration.mjs')) {
  const validateOnly = process.argv.includes('--validate');
  if (validateOnly) {
    const res = validateConfigurationCatalog();
    for (const w of res.warnings) console.warn(`[docs:config:validate] WARN: ${w}`);
    if (res.errors.length > 0) {
      for (const e of res.errors) console.error(`[docs:config:validate] ERROR: ${e}`);
      process.exit(1);
    }
    console.log('[docs:config:validate] OK: catálogos de configuração válidos e sem vazamento de segredos.');
  } else {
    const { web, api } = buildConfigurationCatalog();
    console.log(
      `[docs:config:scan] OK: ${web.summary.totalKeys} chaves WEB, ${api.summary.totalKeys} chaves API, ${api.summary.optionsClassCount} classes Options.`,
    );
  }
}
