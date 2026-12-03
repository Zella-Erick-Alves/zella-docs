import fs from 'node:fs';
import path from 'node:path';
import { readJson, resolveZellaSourcePath } from '../lib.mjs';
import { SECURITY_GENERATED_DIR, scanApiAuthorization } from './scan-api-authorization.mjs';
import { scanWebAuthorization } from './scan-web-authorization.mjs';

function normalizeScreenPath(value) {
  return value.replace(/^\/dashboard(?=\/)/, '').replace(/\/+$/, '') || '/';
}

export function buildUnmappedScreenRows(webData, existingMatrix = []) {
  const mappedScreens = new Set(existingMatrix.map((row) => normalizeScreenPath(row.screen)));
  const seenScreens = new Set();
  const rows = [];

  for (const menuItem of webData.menuItems ?? []) {
    const screen = menuItem.route;
    if (!screen?.startsWith('/')) continue;

    const normalizedScreen = normalizeScreenPath(screen);
    if (mappedScreens.has(normalizedScreen) || seenScreens.has(normalizedScreen)) continue;

    const route = [...webData.routes].reverse().find(
      (candidate) => normalizeScreenPath(candidate.path) === normalizedScreen,
    );
    if (!route || route.effectiveClaims.length > 0) continue;

    seenScreens.add(normalizedScreen);
    const guards = route.effectiveGuards.length > 0 ? route.effectiveGuards.join(', ') : 'nenhum identificado';
    rows.push({
      id: `screen-${normalizedScreen.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
      module: route.feature,
      claimName: '(nenhuma claim explícita na rota)',
      screen,
      action: 'Acesso à tela',
      webPermission: `Sem claim explícita em data.claims; guard: ${guards}; menu filtrado dinamicamente`,
      webFile: route.file,
      httpMethod: '-',
      endpoint: '(não mapeado automaticamente)',
      apiAuthorization: 'Relação entre esta tela e seus endpoints não resolvida automaticamente',
      apiFile: '',
      cqrsRequest: null,
      status: 'UNRESOLVED_MAPPING',
    });
  }

  return rows;
}

export function buildAuthorizationCatalog(options = {}) {
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();
  const webData = options.webData ?? scanWebAuthorization(zellaRoot);
  const apiData = options.apiData ?? scanApiAuthorization(zellaRoot);

  const claimsMap = new Map();

  function ensureClaim(name, type, moduleHint, origin) {
    const key = name;
    if (!claimsMap.has(key)) {
      claimsMap.set(key, {
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        name,
        type,
        module: moduleHint || 'Geral',
        origin,
        acceptedValues: new Set(),
        webUsages: [],
        apiUsages: [],
        status: 'verified',
      });
    }
    return claimsMap.get(key);
  }

  // Register WEB route claims
  for (const r of webData.routes) {
    for (const c of r.effectiveClaims) {
      const entry = ensureClaim(c.nome, 'claim', r.feature, 'WEB Route data.claims / ClaimPerfilAcesso');
      entry.acceptedValues.add(c.valor);
      entry.webUsages.push({
        kind: r.directClaims.length > 0 ? 'route' : 'route-inherited',
        feature: r.feature,
        target: r.path,
        action: c.valor,
        behavior: 'BLOCKED_NAVIGATION',
        file: r.file,
        line: r.line,
      });
    }
  }

  // Register WEB UI usages (concrete claim names)
  for (const u of webData.uiUsages) {
    if (u.claimName.startsWith('(')) continue;
    const type = u.claimName.startsWith('PerfilAcesso.') ? 'contextual-rule' : 'claim';
    const entry = ensureClaim(u.claimName, type, u.feature, u.mechanism);
    for (const part of u.claimValue.split(/[|,]/).map((s) => s.trim()).filter(Boolean)) {
      entry.acceptedValues.add(part);
    }
    entry.webUsages.push({
      kind: 'ui-element',
      feature: u.feature,
      target: u.mechanism,
      action: u.claimValue,
      behavior: u.behavior,
      file: u.file,
      line: u.line,
    });
  }

  // Register API endpoint claims
  for (const ep of apiData.endpoints) {
    for (const grp of ep.claims) {
      for (const c of grp.claims) {
        const entry = ensureClaim(
          c.nome,
          'claim',
          ep.module,
          'SmartZ.API RequireClaimPermission / ClaimPerfilAcesso',
        );
        for (const part of c.valor.split(',').map((s) => s.trim()).filter(Boolean)) {
          entry.acceptedValues.add(part);
        }
        entry.apiUsages.push({
          method: ep.method,
          route: ep.route,
          module: ep.module,
          action: c.valor,
          mode: grp.mode,
          operator: grp.operator,
          cqrsRequest: ep.cqrsRequest,
          file: ep.file,
          line: ep.line,
        });
      }
    }
  }

  // Register API Policies & Explicit Roles
  for (const pol of apiData.policies) {
    const entry = ensureClaim(pol.name, 'policy', 'IA / Autoatendimento', pol.file);
    entry.acceptedValues.add('appointment:create:self');
    entry.apiUsages.push({
      method: 'GROUP',
      route: '/api/v1/autoatendimento/agendamento',
      module: 'IA',
      action: pol.requirements,
      mode: 'POLICY',
      operator: pol.operator,
      cqrsRequest: null,
      file: pol.file,
      line: 1,
    });
  }

  for (const role of apiData.summary.rolesExplicitlyChecked) {
    const entry = ensureClaim(role, 'role', 'Processos', 'IUsuarioAPI.ValidarPermissao (IsInRole)');
    entry.status = 'needs-review';
    entry.apiUsages.push({
      method: 'CHECK',
      route: '/api/v1/TipoMovimentacao',
      module: 'Processos',
      action: 'IsInRole',
      mode: 'ROLE',
      operator: 'OR',
      cqrsRequest: null,
      file: 'API/SmartZ.API/Endpoints/Processos/TiposMovimentacaoEndpoints.cs',
      line: 143,
    });
  }

  // Register Contextual Isolation Rule
  const scopeEntry = ensureClaim(
    'EscopoVisualizacaoUsuario',
    'contextual-rule',
    'Transversal (Application)',
    'API/SmartZ.Application/Common/Authorization/EscopoVisualizacaoUsuario.cs',
  );
  scopeEntry.acceptedValues.add('TodosEstabelecimentos / Estabelecimentos / Clientes / Fornecedores / Transportadores / Materiais');
  for (const iso of apiData.applicationIsolationChecks.slice(0, 25)) {
    scopeEntry.apiUsages.push({
      method: 'HANDLER',
      route: iso.symbols.join(', '),
      module: 'Application',
      action: 'Contextual Isolation',
      mode: 'CONTEXTUAL',
      operator: 'AND',
      cqrsRequest: path.basename(iso.file, '.cs'),
      file: iso.file,
      line: 1,
    });
  }

  const claimsCatalog = Array.from(claimsMap.values())
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      module: c.module,
      origin: c.origin,
      acceptedValues: Array.from(c.acceptedValues).sort(),
      webUsageCount: c.webUsages.length,
      apiUsageCount: c.apiUsages.length,
      status:
        c.status === 'needs-review'
          ? 'needs-review'
          : c.webUsages.length > 0 && c.apiUsages.length > 0
            ? 'verified'
            : 'partial',
      webUsages: c.webUsages.slice(0, 40),
      apiUsages: c.apiUsages.slice(0, 40),
    }))
    .sort((a, b) => b.webUsageCount + b.apiUsageCount - (a.webUsageCount + a.apiUsageCount));

  // Build WEB x API Cross Matrix keyed by resource claim name
  const matrix = [];
  for (const claim of claimsCatalog.filter((c) => c.type === 'claim')) {
    const webRouteSample = claim.webUsages.find((u) => u.kind.startsWith('route'));
    const webUiSample = claim.webUsages.find((u) => u.kind === 'ui-element');
    const apiSamples = claim.apiUsages.slice(0, 5);

    if (apiSamples.length > 0 && claim.webUsages.length > 0) {
      for (const apiUse of apiSamples) {
        const webActions = new Set(claim.webUsages.map((w) => w.action.toLowerCase()));
        const apiActions = apiUse.action
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const exactOverlap = apiActions.some((a) => webActions.has(a));
        const comparison =
          apiUse.operator === 'OR'
            ? 'INTENTIONALLY_DIFFERENT'
            : exactOverlap
              ? 'ALIGNED'
              : 'NEEDS_REVIEW';

        matrix.push({
          id: `${claim.id}-${apiUse.method.toLowerCase()}-${matrix.length + 1}`,
          module: claim.module,
          claimName: claim.name,
          screen: webRouteSample?.target ?? webUiSample?.file ?? '(múltiplas telas)',
          action: apiUse.action,
          webPermission: `${claim.name}:${Array.from(new Set(claim.webUsages.map((w) => w.action))).slice(0, 3).join(', ')}`,
          webFile: webRouteSample?.file ?? webUiSample?.file ?? '',
          httpMethod: apiUse.method,
          endpoint: apiUse.route,
          apiAuthorization: `${claim.name}:${apiUse.action} (${apiUse.mode}${apiUse.operator === 'OR' ? ' OR' : ''})`,
          apiFile: apiUse.file,
          cqrsRequest: apiUse.cqrsRequest,
          status: comparison,
        });
      }
    } else if (claim.webUsages.length > 0 && claim.apiUsages.length === 0) {
      matrix.push({
        id: `${claim.id}-web-only-${matrix.length + 1}`,
        module: claim.module,
        claimName: claim.name,
        screen: webRouteSample?.target ?? webUiSample?.file ?? '(UI)',
        action: claim.acceptedValues.join(', '),
        webPermission: `${claim.name}:${claim.acceptedValues.join(', ')}`,
        webFile: webRouteSample?.file ?? webUiSample?.file ?? '',
        httpMethod: '-',
        endpoint: '(não resolvido estaticamente)',
        apiAuthorization: 'Nenhuma RequireClaimPermission direta encontrada com este nome',
        apiFile: '',
        cqrsRequest: null,
        status: 'API_AUTHORIZATION_NOT_FOUND',
      });
    } else if (claim.apiUsages.length > 0 && claim.webUsages.length === 0) {
      const apiUse = claim.apiUsages[0];
      matrix.push({
        id: `${claim.id}-api-only-${matrix.length + 1}`,
        module: claim.module,
        claimName: claim.name,
        screen: '(sem rota/UI WEB identificada)',
        action: apiUse.action,
        webPermission: 'Nenhum consumo direto encontrado no WEB',
        webFile: '',
        httpMethod: apiUse.method,
        endpoint: apiUse.route,
        apiAuthorization: `${claim.name}:${apiUse.action} (${apiUse.mode})`,
        apiFile: apiUse.file,
        cqrsRequest: apiUse.cqrsRequest,
        status: 'WEB_AUTHORIZATION_NOT_FOUND',
      });
    }
  }

  matrix.push(...buildUnmappedScreenRows(webData, matrix));

  // Build Findings (real evidence-backed observations)
  const findings = [];

  // 1. DigitalTwinHub without [Authorize]
  const unauthHubs = apiData.hubs.filter((h) => !h.hasAuthorizeAttribute);
  for (const hub of unauthHubs) {
    findings.push({
      id: `FIND-HUB-${hub.name.toUpperCase()}`,
      severity: 'HIGH',
      category: 'SignalR sem [Authorize]',
      title: `Hub SignalR "${hub.name}" sem atributo [Authorize]`,
      description: `O hub ${hub.name} não declara [Authorize], diferentemente dos demais hubs SignalR do sistema.`,
      evidence: hub.file,
      impact: 'Conexões WebSocket podem ingressar em grupos por estabelecimento sem verificação declarativa de autenticação no hub.',
      recommendation: 'Avaliar adição de [Authorize] e validação de acesso ao EstabelecimentoId no método JoinEstabelecimentoGroup no repositório ZELLA.',
      confirmationStatus: 'CONFIRMADO_NO_CODIGO',
    });
  }

  // 2. Endpoints without explicit RequireAuthorization or AllowAnonymous
  const noAuthEndpoints = apiData.endpoints.filter(
    (e) => !e.requiresAuthentication && !e.allowAnonymous && !e.usesCustomHeaderAuth,
  );
  if (noAuthEndpoints.length > 0) {
    const groupedByFile = new Map();
    for (const ep of noAuthEndpoints) {
      if (!groupedByFile.has(ep.file)) groupedByFile.set(ep.file, []);
      groupedByFile.get(ep.file).push(`${ep.method} ${ep.route}`);
    }
    for (const [file, list] of groupedByFile.entries()) {
      findings.push({
        id: `FIND-API-NOAUTH-${path.basename(file, '.cs').toUpperCase()}`,
        severity: file.includes('Autenticacao') || file.includes('Dashboard') ? 'HIGH' : 'MEDIUM',
        category: 'Endpoint sem metadata explícita de autorização',
        title: `${path.basename(file, '.cs')}: ${list.length} rota(s) sem RequireAuthorization/AllowAnonymous`,
        description: `Rotas observadas sem metadata declarativa de autenticação ou AllowAnonymous: ${list.slice(0, 5).join(', ')}${list.length > 5 ? '...' : ''}.`,
        evidence: file,
        impact: 'Como não há FallbackPolicy configurada em AddAuthorization, rotas sem RequireAuthorization permanecem acessíveis sem autenticação Bearer.',
        recommendation: 'Revisar cada rota no ZELLA: adicionar .AllowAnonymous() para rotas intencionalmente públicas ou .RequireAuthorization()/.RequireClaimPermission() para operações protegidas.',
        confirmationStatus: 'REQUER_REVISAO_SEMANTICA',
      });
    }
  }

  // 3. Role check vs JWT without role claims
  findings.push({
    id: 'FIND-ROLE-JWT-MISMATCH',
    severity: 'MEDIUM',
    category: 'Role vs JWT',
    title: 'TiposMovimentacaoEndpoints usa IsInRole sem roles emitidas no JwtTokenGenerator',
    description: 'TiposMovimentacaoEndpoints.cs chama IUsuarioAPI.ValidarPermissao("ADMINISTRADOR_SAOMARTINHO"/"ADMINISTRADOR_ZELLA"), que delega para HttpContext.User.IsInRole, porém JwtTokenGenerator emite apenas claims de identidade (NameIdentifier/Email/Name/sub).',
    evidence: 'API/SmartZ.API/Endpoints/Processos/TiposMovimentacaoEndpoints.cs',
    impact: 'A verificação por role pode nunca retornar verdadeiro em tokens emitidos pelo fluxo JWT padrão.',
    recommendation: 'Padronizar a verificação usando RequireClaimPermission ou confirmar se o fluxo entra por outro provedor de identidade.',
    confirmationStatus: 'CONFIRMADO_NO_CODIGO',
  });

  // 4. Substring Contains matching
  findings.push({
    id: 'FIND-SUBSTRING-CLAIM-MATCH',
    severity: 'LOW',
    category: 'Matching de Claims',
    title: 'Comparação por substring (Contains / includes) em BaseGuard e CustomAuthorization',
    description: 'BaseGuard.ValidateClaims (WEB) e CustomAuthorization.ValidateUserClaimsAsync (API) verificam claimValue por substring (includes/Contains), enquanto RequireExactClaimPermission faz comparação exata.',
    evidence: 'API/SmartZ.API/Extensions/Claims/CustomAuthorization.cs',
    impact: 'Valores de claim que sejam prefixo ou substring de outro valor podem gerar falsos positivos se novas ações compartilharem radicais.',
    recommendation: 'Preferir comparação por token exato separado por vírgula (como em ClaimHelperService.validarClaims) ou RequireExactClaimPermission.',
    confirmationStatus: 'CONFIRMADO_NO_CODIGO',
  });

  // 5. SmartzAdm asymmetry between verificarClaim and validarClaims
  findings.push({
    id: 'FIND-WEB-SMARTZADM-ASYMMETRY',
    severity: 'LOW',
    category: 'Divergência interna WEB',
    title: 'BaseFormComponent.verificarClaim não aplica bypass SmartzAdm (diferente de ClaimHelperService.validarClaims)',
    description: 'ClaimHelperService.validarClaims retorna true quando o usuário possui SmartzAdm na claim, mas BaseFormComponent.verificarClaim exige correspondência exata do valor sem checar SmartzAdm.',
    evidence: 'WEB/src/app/shared/base-form.component.ts',
    impact: 'Usuários administradores podem ter botões ocultados em telas que usam verificarClaim em vez de validarClaims.',
    recommendation: 'Unificar a verificação no ClaimHelperService no repositório ZELLA.',
    confirmationStatus: 'CONFIRMADO_NO_CODIGO',
  });

  // 6. WEB-only claims (API not resolved statically)
  const webOnlyCount = matrix.filter((m) => m.status === 'API_AUTHORIZATION_NOT_FOUND').length;
  if (webOnlyCount > 0) {
    findings.push({
      id: 'FIND-MATRIX-WEB-ONLY',
      severity: 'INFO',
      category: 'Mapeamento WEB × API',
      title: `${webOnlyCount} claim(s) encontradas no WEB sem RequireClaimPermission direta correspondente na API`,
      description: 'Algumas claims utilizadas em rotas ou botões do WEB não apareceram em chamadas RequireClaimPermission estáticas na API (podem usar nome diferente no backend, checagem dinâmica ou perfil).',
      evidence: 'docs/generated/security/authorization-matrix.json',
      impact: 'Exige conferência manual para confirmar se os endpoints consumidos possuem outra claim ou proteção contextual equivalente.',
      recommendation: 'Revisar os itens marcados como API_AUTHORIZATION_NOT_FOUND na Matriz WEB × API.',
      confirmationStatus: 'REQUER_REVISAO_SEMANTICA',
    });
  }

  fs.mkdirSync(SECURITY_GENERATED_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(SECURITY_GENERATED_DIR, 'claims-catalog.json'),
    JSON.stringify(claimsCatalog, null, 2),
  );
  fs.writeFileSync(
    path.join(SECURITY_GENERATED_DIR, 'authorization-matrix.json'),
    JSON.stringify(matrix, null, 2),
  );
  fs.writeFileSync(
    path.join(SECURITY_GENERATED_DIR, 'authorization-findings.json'),
    JSON.stringify(findings, null, 2),
  );

  return {
    claimsCount: claimsCatalog.length,
    matrixCount: matrix.length,
    findingsCount: findings.length,
    webSummary: webData.summary,
    apiSummary: apiData.summary,
  };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('build-authorization-catalog.mjs')
) {
  const res = buildAuthorizationCatalog();
  console.log(
    `[docs:auth:scan] OK: ${res.claimsCount} claims/policies/roles catalogadas, ${res.matrixCount} linhas na matriz WEB x API, ${res.findingsCount} achados/divergências.`,
  );
}
