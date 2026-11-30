import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, resolveZellaSourcePath } from '../lib.mjs';

export const SECURITY_GENERATED_DIR = path.join(ROOT_DIR, 'docs', 'generated', 'security');

function walkFiles(dir, predicate, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, acc);
    } else if (entry.isFile() && predicate(full)) {
      acc.push(full);
    }
  }
  return acc;
}

function getApiModuleFromRelPath(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  const m = norm.match(/API\/SmartZ\.API\/Endpoints\/([^/]+)\//);
  return m ? m[1] : 'Root';
}

export function parseApiEndpointFile(relPath, content) {
  const moduleName = getApiModuleFromRelPath(relPath);
  const endpoints = [];

  // Parse group definitions: var <varName> = app.MapGroup("...") ...;
  const groups = new Map();
  const groupRegex =
    /(?:var|RouteGroupBuilder)\s+(\w+)\s*=\s*[\w.]+\.MapGroup\(\s*"([^"]+)"\s*\)([\s\S]*?);/g;
  let gm;
  while ((gm = groupRegex.exec(content)) !== null) {
    const [, varName, prefix, chain] = gm;
    groups.set(varName, {
      prefix,
      requireAuth: /\.RequireAuthorization\(/.test(chain),
      policy: chain.match(/\.RequireAuthorization\(\s*([^)\s]+)\s*\)/)?.[1] ?? null,
      allowAnonymous: /\.AllowAnonymous\(\)/.test(chain),
      claims: extractClaimFilters(chain),
      filters: extractEndpointFilters(chain),
    });
  }

  // Parse MapGet/MapPost/MapPut/MapDelete/MapPatch statements
  const mapRegex =
    /(\w+)\.Map(Get|Post|Put|Delete|Patch)\(\s*"([^"]*)"([\s\S]*?)\)\s*([\s\S]*?);/g;
  let mm;
  while ((mm = mapRegex.exec(content)) !== null) {
    const [fullMatch, targetVar, httpMethod, subRoute, handlerBody, tailChain] = mm;
    const groupInfo = groups.get(targetVar) ?? {
      prefix: '',
      requireAuth: false,
      policy: null,
      allowAnonymous: false,
      claims: [],
      filters: [],
    };

    const combinedChain = `${handlerBody}\n${tailChain}`;
    const routeClaims = extractClaimFilters(tailChain);
    const inlineClaims = extractInlineValidations(handlerBody);
    const routeFilters = extractEndpointFilters(tailChain);
    const routeRequireAuth = /\.RequireAuthorization\(/.test(tailChain);
    const routeAllowAnon = /\.AllowAnonymous\(\)/.test(tailChain);
    const routePolicy =
      tailChain.match(/\.RequireAuthorization\(\s*([^)\s]+)\s*\)/)?.[1] ?? groupInfo.policy;

    const effectiveClaims = [...groupInfo.claims, ...routeClaims, ...inlineClaims];
    const effectiveFilters = Array.from(new Set([...groupInfo.filters, ...routeFilters]));
    const requiresAuthentication =
      !routeAllowAnon &&
      (groupInfo.requireAuth ||
        routeRequireAuth ||
        effectiveClaims.length > 0 ||
        effectiveFilters.length > 0 ||
        Boolean(routePolicy));

    // Extract referenced Command/Query name when present
    const cqrsMatch = handlerBody.match(/\b([A-Z]\w+(?:Command|Query))\b/);
    const line = content.slice(0, mm.index).split(/\r?\n/).length;

    const fullRoute = combineRoutes(groupInfo.prefix, subRoute);
    endpoints.push({
      module: moduleName,
      method: httpMethod.toUpperCase(),
      route: fullRoute,
      file: relPath,
      line,
      allowAnonymous: routeAllowAnon || (groupInfo.allowAnonymous && !routeRequireAuth),
      requiresAuthentication,
      inheritedGroupAuth: groupInfo.requireAuth || groupInfo.claims.length > 0,
      policy: routePolicy,
      claims: effectiveClaims,
      endpointFilters: effectiveFilters,
      cqrsRequest: cqrsMatch ? cqrsMatch[1] : null,
      usesRoleCheck: /ValidarPermissao\s*\(/.test(fullMatch),
      usesCustomHeaderAuth: /X-SmartZ-Integration-Key/i.test(fullMatch),
    });
  }

  return endpoints;
}

function combineRoutes(prefix, sub) {
  const cleanPrefix = (prefix || '').replace(/\/+$/, '');
  const cleanSub = (sub || '').replace(/^\/+/, '');
  if (!cleanPrefix && !cleanSub) return '/';
  if (!cleanPrefix) return `/${cleanSub}`;
  if (!cleanSub) return cleanPrefix;
  return `${cleanPrefix}/${cleanSub}`;
}

function extractClaimFilters(chain) {
  const found = [];
  // RequireClaimPermission("A", "B", ("C", "D"), ...)
  const reqRegex =
    /\.Require(Exact)?ClaimPermission\(\s*([^)]+(?:\([^)]*\)[^)]*)*)\)/g;
  let m;
  while ((m = reqRegex.exec(chain)) !== null) {
    const isExact = Boolean(m[1]);
    const argsRaw = m[2];
    const pairs = [];
    // Primary pair: first two string literals or MonitoramentoPermissions constants
    const normalized = argsRaw
      .replace(/MonitoramentoPermissions\.GlobalClaim/g, '"MonitoramentoTecnicoGlobal"')
      .replace(/MonitoramentoPermissions\.StackTraceClaim/g, '"MonitoramentoStackTrace"')
      .replace(/MonitoramentoPermissions\.Consultar/g, '"Consultar"');

    const strMatches = [...normalized.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
    for (let i = 0; i + 1 < strMatches.length; i += 2) {
      pairs.push({ nome: strMatches[i], valor: strMatches[i + 1] });
    }
    if (pairs.length > 0) {
      found.push({
        mode: isExact ? 'EXACT' : 'SUBSTRING',
        operator: pairs.length > 1 ? 'OR' : 'SINGLE',
        claims: pairs,
      });
    }
  }
  return found;
}

function extractInlineValidations(body) {
  const found = [];
  const inlineRegex = /ValidateUserClaimsAsync\([^,]+,\s*"([^"]+)"\s*,\s*"([^"]+)"/g;
  let m;
  while ((m = inlineRegex.exec(body)) !== null) {
    found.push({
      mode: 'INLINE_SUBSTRING',
      operator: 'SINGLE',
      claims: [{ nome: m[1], valor: m[2] }],
    });
  }
  return found;
}

function extractEndpointFilters(chain) {
  const filters = [];
  const fRegex = /\.AddEndpointFilter<([^>]+)>/g;
  let m;
  while ((m = fRegex.exec(chain)) !== null) {
    filters.push(m[1].trim());
  }
  return filters;
}

export function scanApiAuthorization(zellaRoot = resolveZellaSourcePath()) {
  const endpointsDir = path.join(zellaRoot, 'API', 'SmartZ.API', 'Endpoints');
  const hubsDir = path.join(zellaRoot, 'API', 'SmartZ.API', 'Hubs');
  const applicationDir = path.join(zellaRoot, 'API', 'SmartZ.Application');

  if (!fs.existsSync(endpointsDir)) {
    throw new Error(`Diretório API Endpoints não encontrado em: ${endpointsDir}`);
  }

  const endpointFiles = walkFiles(endpointsDir, (f) => f.endsWith('.cs'));
  const endpoints = [];
  for (const file of endpointFiles) {
    const relPath = path.relative(zellaRoot, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    endpoints.push(...parseApiEndpointFile(relPath, content));
  }

  // Scan SignalR Hubs
  const hubs = [];
  for (const file of walkFiles(hubsDir, (f) => f.endsWith('.cs'))) {
    const relPath = path.relative(zellaRoot, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const className = content.match(/class\s+(\w+)/)?.[1] ?? path.basename(file, '.cs');
    hubs.push({
      name: className,
      file: relPath,
      hasAuthorizeAttribute: /\[Authorize(?:\([^\]]*\))?\]/.test(content),
    });
  }

  // Scan Application establishment-isolation checks
  const applicationIsolationChecks = [];
  for (const file of walkFiles(applicationDir, (f) => f.endsWith('.cs'))) {
    const content = fs.readFileSync(file, 'utf8');
    if (
      /EscopoVisualizacaoUsuario|TodosEstabelecimentos|EstabelecimentoMensageriaAccess|TolfluxAcessoOrdem|TulhaAcessoOrdem|OperacaoPatioFiltro/.test(
        content,
      )
    ) {
      const relPath = path.relative(zellaRoot, file).replace(/\\/g, '/');
      const matched = [];
      for (const sym of [
        'EscopoVisualizacaoUsuario',
        'TodosEstabelecimentos',
        'EstabelecimentoMensageriaAccess',
        'TolfluxAcessoOrdem',
        'TulhaAcessoOrdem',
        'OperacaoPatioFiltro',
      ]) {
        if (content.includes(sym)) matched.push(sym);
      }
      applicationIsolationChecks.push({
        file: relPath,
        symbols: matched,
      });
    }
  }

  const policies = [
    {
      name: 'AutoatendimentoAgendamento',
      scheme: 'SmartZ.Autoatendimento',
      file: 'API/SmartZ.API/Configuration/Authentication.cs',
      requirements: 'Authenticated user + claim smartz.action.scope == appointment:create:self',
      operator: 'AND',
    },
  ];

  const schemes = [
    {
      name: 'Bearer (JwtBearer)',
      file: 'API/SmartZ.API/Configuration/Authentication.cs',
      notes: 'Token via cookie smartz.token, Authorization Bearer ou ?access_token em /hubs/importacao-regra-codif; OnTokenValidated checa Sessao 24h.',
    },
    {
      name: 'Entra (condicional)',
      file: 'API/SmartZ.API/Configuration/Authentication.cs',
      notes: 'Registrado somente quando Entra:TenantId e Entra:Audience estão configurados.',
    },
    {
      name: 'SmartZ.Autoatendimento',
      file: 'API/SmartZ.API/Configuration/AutoatendimentoAuthenticationHandler.cs',
      notes: 'Sessão de autoatendimento via X-Autoatendimento-Session, Bearer ou cookie smartz.action.',
    },
  ];

  const payload = {
    generatedAt: new Date().toISOString(),
    summary: {
      endpointFilesScanned: endpointFiles.length,
      endpointsCount: endpoints.length,
      protectedEndpointsCount: endpoints.filter((e) => e.requiresAuthentication).length,
      allowAnonymousCount: endpoints.filter((e) => e.allowAnonymous).length,
      unclassifiedNoAuthCount: endpoints.filter(
        (e) => !e.requiresAuthentication && !e.allowAnonymous,
      ).length,
      policiesCount: policies.length,
      authorizationHandlersCount: 0,
      rolesExplicitlyChecked: ['ADMINISTRADOR_SAOMARTINHO', 'ADMINISTRADOR_ZELLA'],
      hubsCount: hubs.length,
      applicationIsolationFilesCount: applicationIsolationChecks.length,
    },
    schemes,
    policies,
    hubs,
    endpoints,
    applicationIsolationChecks,
  };

  fs.mkdirSync(SECURITY_GENERATED_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(SECURITY_GENERATED_DIR, 'api-authorization.json'),
    JSON.stringify(payload, null, 2),
  );

  return payload;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('scan-api-authorization.mjs')
) {
  const res = scanApiAuthorization();
  console.log(
    `[docs:auth:api] OK: ${res.summary.endpointsCount} endpoints (${res.summary.protectedEndpointsCount} protegidos, ${res.summary.allowAnonymousCount} AllowAnonymous, ${res.summary.unclassifiedNoAuthCount} sem metadata explícita), ${res.summary.applicationIsolationFilesCount} arquivos Application com isolamento contextual.`,
  );
}
