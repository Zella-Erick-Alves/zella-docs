import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { ROOT_DIR, readJson } from '../lib.mjs';
import { SECURITY_GENERATED_DIR } from './scan-api-authorization.mjs';

const REPORTS_SECURITY_DIR = path.join(ROOT_DIR, 'docs', 'reports', 'security');

const ClaimEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['claim', 'role', 'policy', 'contextual-rule']),
  module: z.string().min(1),
  origin: z.string().min(1),
  acceptedValues: z.array(z.string()),
  webUsageCount: z.number().int().nonnegative(),
  apiUsageCount: z.number().int().nonnegative(),
  status: z.string().min(1),
});

const MatrixEntrySchema = z.object({
  id: z.string().min(1),
  module: z.string().min(1),
  claimName: z.string().min(1),
  screen: z.string().min(1),
  action: z.string().min(1),
  webPermission: z.string().min(1),
  httpMethod: z.string().min(1),
  endpoint: z.string().min(1),
  apiAuthorization: z.string().min(1),
  status: z.enum([
    'ALIGNED',
    'WEB_MORE_RESTRICTIVE',
    'API_MORE_RESTRICTIVE',
    'INTENTIONALLY_DIFFERENT',
    'API_AUTHORIZATION_NOT_FOUND',
    'WEB_AUTHORIZATION_NOT_FOUND',
    'DYNAMIC_AUTHORIZATION',
    'UNRESOLVED_MAPPING',
    'NEEDS_REVIEW',
  ]),
});

const FindingSchema = z.object({
  id: z.string().min(1),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']),
  category: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  evidence: z.string().min(1),
  recommendation: z.string().min(1),
});

export function validateAuthorizationMapping() {
  const errors = [];
  const requiredFiles = [
    'web-authorization.json',
    'api-authorization.json',
    'claims-catalog.json',
    'authorization-matrix.json',
    'authorization-findings.json',
  ];

  for (const f of requiredFiles) {
    if (!fs.existsSync(path.join(SECURITY_GENERATED_DIR, f))) {
      errors.push(`Arquivo gerado ausente: docs/generated/security/${f}`);
    }
  }
  if (errors.length > 0) {
    return { errors, stats: null };
  }

  const web = readJson(path.join(SECURITY_GENERATED_DIR, 'web-authorization.json'));
  const api = readJson(path.join(SECURITY_GENERATED_DIR, 'api-authorization.json'));
  const claims = readJson(path.join(SECURITY_GENERATED_DIR, 'claims-catalog.json'));
  const matrix = readJson(path.join(SECURITY_GENERATED_DIR, 'authorization-matrix.json'));
  const findings = readJson(path.join(SECURITY_GENERATED_DIR, 'authorization-findings.json'));

  const seenClaimIds = new Set();
  for (const c of claims) {
    const parsed = ClaimEntrySchema.safeParse(c);
    if (!parsed.success) {
      errors.push(`claims-catalog.json (${c.id ?? 'unknown'}): ${parsed.error.issues[0].message}`);
    }
    if (seenClaimIds.has(c.id)) {
      errors.push(`claims-catalog.json: ID duplicado "${c.id}"`);
    }
    seenClaimIds.add(c.id);
  }

  const seenMatrixIds = new Set();
  for (const m of matrix) {
    const parsed = MatrixEntrySchema.safeParse(m);
    if (!parsed.success) {
      errors.push(`authorization-matrix.json (${m.id ?? 'unknown'}): ${parsed.error.issues[0].message}`);
    }
    if (seenMatrixIds.has(m.id)) {
      errors.push(`authorization-matrix.json: ID duplicado "${m.id}"`);
    }
    seenMatrixIds.add(m.id);
  }

  for (const f of findings) {
    const parsed = FindingSchema.safeParse(f);
    if (!parsed.success) {
      errors.push(`authorization-findings.json (${f.id ?? 'unknown'}): ${parsed.error.issues[0].message}`);
    }
  }

  return {
    errors,
    stats: {
      webRoutes: web.summary.routesCount,
      webUiUsages: web.summary.uiConditionalUsagesCount,
      apiEndpoints: api.summary.endpointsCount,
      claims: claims.length,
      matrixRows: matrix.length,
      findings: findings.length,
    },
  };
}

export function generateSecurityReports() {
  const web = readJson(path.join(SECURITY_GENERATED_DIR, 'web-authorization.json'));
  const api = readJson(path.join(SECURITY_GENERATED_DIR, 'api-authorization.json'));
  const claims = readJson(path.join(SECURITY_GENERATED_DIR, 'claims-catalog.json'));
  const matrix = readJson(path.join(SECURITY_GENERATED_DIR, 'authorization-matrix.json'));
  const findings = readJson(path.join(SECURITY_GENERATED_DIR, 'authorization-findings.json'));

  fs.mkdirSync(REPORTS_SECURITY_DIR, { recursive: true });

  // 1. AUTH-DOC-01-WEB.md
  fs.writeFileSync(
    path.join(REPORTS_SECURITY_DIR, 'AUTH-DOC-01-WEB.md'),
    `# AUTH-DOC-01 — Inventário de Autorização no WEB\n\n` +
      `- **Arquivos de rotas analisados:** ${web.summary.routeFilesScanned}\n` +
      `- **Rotas mapeadas:** ${web.summary.routesCount} (${web.summary.routesWithDirectClaims} com claims diretas, ${web.summary.routesWithInheritedClaims} herdadas)\n` +
      `- **Usos condicionais na UI (botões, formulários, campos, flags):** ${web.summary.uiConditionalUsagesCount}\n` +
      `- **Itens de menu mapeados:** ${web.summary.menuItemsCount} (filtrados via \`GET /api/v1/Usuario/ObterMenu\`)\n` +
      `- **Diretivas customizadas de autorização:** ${web.summary.customDirectivesCount}\n\n` +
      `## Guards Identificados\n\n` +
      web.summary.guards.map((g) => `- \`${g.name}\` (\`${g.file}\`)`).join('\n') +
      `\n`,
  );

  // 2. AUTH-DOC-02-API.md
  fs.writeFileSync(
    path.join(REPORTS_SECURITY_DIR, 'AUTH-DOC-02-API.md'),
    `# AUTH-DOC-02 — Inventário de Autorização na API\n\n` +
      `- **Arquivos de endpoints analisados:** ${api.summary.endpointFilesScanned}\n` +
      `- **Operações HTTP mapeadas:** ${api.summary.endpointsCount}\n` +
      `- **Operações protegidas (auth/claim/policy/filter):** ${api.summary.protectedEndpointsCount}\n` +
      `- **Operações explicitamente \`AllowAnonymous\`:** ${api.summary.allowAnonymousCount}\n` +
      `- **Operações sem metadata explícita:** ${api.summary.unclassifiedNoAuthCount}\n` +
      `- **Policies ASP.NET Core:** ${api.summary.policiesCount} (\`AutoatendimentoAgendamento\`)\n` +
      `- **\`IAuthorizationHandler\`:** ${api.summary.authorizationHandlersCount} (autorização via \`IEndpointFilter\`)\n` +
      `- **Arquivos Application com isolamento contextual (\`EscopoVisualizacaoUsuario\` / \`TodosEstabelecimentos\`):** ${api.summary.applicationIsolationFilesCount}\n`,
  );

  // 3. AUTH-DOC-03-MATRIX.md
  const byStatus = matrix.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1;
    return acc;
  }, {});
  fs.writeFileSync(
    path.join(REPORTS_SECURITY_DIR, 'AUTH-DOC-03-MATRIX.md'),
    `# AUTH-DOC-03 — Matriz Cruzada WEB × API\n\n` +
      `- **Total de claims/policies/roles/regras catalogadas:** ${claims.length}\n` +
      `- **Total de relações na matriz WEB × API:** ${matrix.length}\n\n` +
      `## Distribuição por Situação\n\n` +
      Object.entries(byStatus)
        .map(([k, v]) => `- \`${k}\`: **${v}**`)
        .join('\n') +
      `\n`,
  );

  // 4. AUTH-DOC-04-GAPS.md
  fs.writeFileSync(
    path.join(REPORTS_SECURITY_DIR, 'AUTH-DOC-04-GAPS.md'),
    `# AUTH-DOC-04 — Divergências e Achados de Autorização\n\n` +
      `Total de registros: **${findings.length}**\n\n` +
      findings
        .map(
          (f) =>
            `## [${f.severity}] ${f.id} — ${f.title}\n\n- **Categoria:** ${f.category}\n- **Evidência:** \`${f.evidence}\`\n- **Descrição:** ${f.description}\n- **Recomendação:** ${f.recommendation}\n`,
        )
        .join('\n'),
  );

  // 5. AUTH-DOC-05-VALIDATION.md
  const validation = validateAuthorizationMapping();
  fs.writeFileSync(
    path.join(REPORTS_SECURITY_DIR, 'AUTH-DOC-05-VALIDATION.md'),
    `# AUTH-DOC-05 — Validação Estrutural do Mapeamento de Autorização\n\n` +
      `- **Status estrutural:** ${validation.errors.length === 0 ? 'APROVADO (0 erros)' : `FALHOU (${validation.errors.length} erros)`}\n` +
      `- **Claims catalogadas:** ${claims.length}\n` +
      `- **Linhas da matriz:** ${matrix.length}\n` +
      `- **Achados registrados para revisão:** ${findings.length}\n`,
  );

  return { reportsGenerated: 5, errors: validation.errors };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-authorization-mapping.mjs')
) {
  const args = process.argv.slice(2);
  if (args.includes('--report')) {
    const res = generateSecurityReports();
    if (res.errors.length > 0) {
      res.errors.forEach((e) => console.error(`[docs:auth:report] ERROR: ${e}`));
      process.exit(1);
    }
    console.log(`[docs:auth:report] OK: ${res.reportsGenerated} relatórios gerados em docs/reports/security/.`);
  } else {
    const res = validateAuthorizationMapping();
    if (res.errors.length > 0) {
      res.errors.forEach((e) => console.error(`[docs:auth:validate] ERROR: ${e}`));
      process.exit(1);
    }
    console.log(
      `[docs:auth:validate] OK: ${res.stats.claims} claims, ${res.stats.matrixRows} linhas na matriz, ${res.stats.findings} achados validados.`,
    );
  }
}
