import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { ROOT_DIR, resolveZellaSourcePath } from '../lib.mjs';

const require = createRequire(path.join(ROOT_DIR, 'package.json'));
const ts = require('typescript');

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

function getFeatureFromRelPath(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  const m = norm.match(/WEB\/src\/app\/features\/([^/]+)\//);
  if (m) return m[1];
  if (norm.includes('WEB/src/app/shared/')) return 'shared';
  if (norm.includes('WEB/src/app/core/')) return 'core';
  return 'root';
}

function readStringLiteral(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return null;
}

export function parseRoutesFromSource(relPath, sourceText) {
  const sf = ts.createSourceFile(relPath, sourceText, ts.ScriptTarget.Latest, true);
  const routes = [];
  const feature = getFeatureFromRelPath(relPath);

  function extractClaimsArray(expr) {
    const claims = [];
    if (!expr || !ts.isArrayLiteralExpression(expr)) return claims;
    for (const el of expr.elements) {
      if (!ts.isObjectLiteralExpression(el)) continue;
      let nome = null;
      let valor = null;
      for (const prop of el.properties) {
        if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) continue;
        if (prop.name.text === 'nome') nome = readStringLiteral(prop.initializer);
        if (prop.name.text === 'valor') valor = readStringLiteral(prop.initializer);
      }
      if (nome && valor) {
        claims.push({ nome, valor });
      }
    }
    return claims;
  }

  function visitRouteObject(obj, parentPath, inheritedGuards, inheritedClaims) {
    let routePath = '';
    const guards = [];
    const directClaims = [];
    let childrenExpr = null;
    let lazy = false;

    for (const prop of obj.properties) {
      if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) continue;
      const key = prop.name.text;
      if (key === 'path') {
        routePath = readStringLiteral(prop.initializer) ?? '';
      } else if (key === 'canActivate' && ts.isArrayLiteralExpression(prop.initializer)) {
        for (const el of prop.initializer.elements) {
          guards.push(el.getText(sf).trim());
        }
      } else if (key === 'data' && ts.isObjectLiteralExpression(prop.initializer)) {
        for (const dataProp of prop.initializer.properties) {
          if (
            ts.isPropertyAssignment(dataProp) &&
            ts.isIdentifier(dataProp.name) &&
            dataProp.name.text === 'claims'
          ) {
            directClaims.push(...extractClaimsArray(dataProp.initializer));
          }
        }
      } else if (key === 'children' && ts.isArrayLiteralExpression(prop.initializer)) {
        childrenExpr = prop.initializer;
      } else if (key === 'loadComponent' || key === 'loadChildren') {
        lazy = true;
      }
    }

    const combinedPath = [parentPath, routePath].filter(Boolean).join('/') || '/';
    const line = sf.getLineAndCharacterOfPosition(obj.getStart(sf)).line + 1;
    const effectiveGuards = Array.from(new Set([...inheritedGuards, ...guards]));
    const effectiveClaims = directClaims.length > 0 ? directClaims : inheritedClaims;

    if (routePath !== '' || guards.length > 0 || directClaims.length > 0) {
      routes.push({
        feature,
        path: combinedPath.startsWith('/') ? combinedPath : `/${combinedPath}`,
        file: relPath,
        line,
        lazy,
        directGuards: guards,
        inheritedGuards,
        effectiveGuards,
        directClaims,
        inheritedClaims: directClaims.length === 0 ? inheritedClaims : [],
        effectiveClaims,
      });
    }

    if (childrenExpr) {
      for (const child of childrenExpr.elements) {
        if (ts.isObjectLiteralExpression(child)) {
          visitRouteObject(child, combinedPath, effectiveGuards, effectiveClaims);
        }
      }
    }
  }

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      const typeText = node.type?.getText(sf) ?? '';
      const nameText = node.name.getText(sf);
      if (typeText.includes('Routes') || /routes/i.test(nameText)) {
        for (const el of node.initializer.elements) {
          if (ts.isObjectLiteralExpression(el)) {
            visitRouteObject(el, '', [], []);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return routes;
}

export function scanUiUsagesInFile(relPath, content) {
  const usages = [];
  const feature = getFeatureFromRelPath(relPath);
  const lines = content.split(/\r?\n/);

  const patterns = [
    {
      regex: /validarClaims\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/g,
      mechanism: 'ClaimHelperService.validarClaims',
      behavior: relPath.endsWith('.html') ? 'HIDDEN' : 'BLOCKED_ACTION',
    },
    {
      regex: /verificarClaim\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/g,
      mechanism: 'BaseFormComponent.verificarClaim',
      behavior: relPath.endsWith('.html') ? 'HIDDEN' : 'BLOCKED_ACTION',
    },
    {
      regex: /deveDesabilitarFormulario\(\s*['"]([^'"]+)['"]\s*\)/g,
      mechanism: 'ClaimHelperService.deveDesabilitarFormulario',
      behavior: 'DISABLED',
      defaultAction: 'Adicionar|Atualizar',
    },
    {
      regex: /possuiPermissaoNaRota\([^,]+,\s*['"]([^'"]+)['"](?:\s*,\s*['"]([^'"]+)['"])?/g,
      mechanism: 'ClaimHelperService.possuiPermissaoNaRota',
      behavior: 'HIDDEN',
      isRouteDerived: true,
    },
    {
      regex: /\b(podeEditarNaRota|podeAdicionarNaRota|podeExcluirNaRota)\b/g,
      mechanism: 'ListarBaseComponent',
      behavior: 'HIDDEN',
      isListarBase: true,
    },
    {
      regex: /\[?(habilitarDeletar|habilitarConfirmar|exibirNovo)\]?\s*=/g,
      mechanism: 'CrudFooter / HeaderListagem',
      behavior: 'HIDDEN',
      isCrudBinding: true,
    },
    {
      regex: /possuiPermissaoImportacao\([^,]+,\s*['"]([^'"]+)['"]/g,
      mechanism: 'possuiPermissaoImportacao',
      behavior: 'HIDDEN',
      isImportacao: true,
    },
    {
      regex: /\b(permiteUtilizarIA|permiteVisualizarDocumentos)\b/g,
      mechanism: 'PerfilAcesso.flag',
      behavior: 'CONDITIONAL_DATA',
      isProfileFlag: true,
    },
  ];

  lines.forEach((lineText, idx) => {
    const line = idx + 1;
    for (const p of patterns) {
      p.regex.lastIndex = 0;
      let m;
      while ((m = p.regex.exec(lineText)) !== null) {
        let claimName = m[1];
        let claimValue = m[2] ?? p.defaultAction ?? 'Consultar';

        if (p.isRouteDerived) {
          claimValue = m[1];
          claimName = m[2] ?? '(herdada da rota)';
        } else if (p.isListarBase) {
          claimName = '(herdada da rota)';
          claimValue =
            m[1] === 'podeAdicionarNaRota'
              ? 'Adicionar'
              : m[1] === 'podeEditarNaRota'
                ? 'Atualizar'
                : 'Excluir';
        } else if (p.isCrudBinding) {
          claimName = '(binding CRUD)';
          claimValue = m[1];
        } else if (p.isImportacao) {
          claimName = 'Importacao:*';
          claimValue = m[1];
        } else if (p.isProfileFlag) {
          claimName = `PerfilAcesso.${m[1]}`;
          claimValue = 'true';
        }

        usages.push({
          feature,
          file: relPath,
          line,
          mechanism: p.mechanism,
          claimName,
          claimValue,
          behavior: p.behavior,
          snippet: lineText.trim().slice(0, 140),
        });
      }
    }
  });

  return usages;
}

export function scanWebAuthorization(zellaRoot = resolveZellaSourcePath()) {
  const webAppDir = path.join(zellaRoot, 'WEB', 'src', 'app');
  if (!fs.existsSync(webAppDir)) {
    throw new Error(`Diretório WEB não encontrado em: ${webAppDir}`);
  }

  const routeFiles = walkFiles(webAppDir, (f) => f.endsWith('.routes.ts'));
  const routes = [];
  for (const file of routeFiles) {
    const relPath = path.relative(zellaRoot, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    routes.push(...parseRoutesFromSource(relPath, content));
  }

  const codeFiles = walkFiles(
    webAppDir,
    (f) => (f.endsWith('.ts') || f.endsWith('.html')) && !f.endsWith('.spec.ts') && !f.endsWith('.cy.ts'),
  );
  const uiUsages = [];
  for (const file of codeFiles) {
    const relPath = path.relative(zellaRoot, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    uiUsages.push(...scanUiUsagesInFile(relPath, content));
  }

  // Scan static menu items
  const menuServicePath = path.join(webAppDir, 'shared', 'layout', 'app.menu.service.ts');
  const menuItems = [];
  if (fs.existsSync(menuServicePath)) {
    const menuText = fs.readFileSync(menuServicePath, 'utf8');
    const routerLinkRegex = /routerLink:\s*\[\s*['"]([^'"]+)['"]\s*\]/g;
    let m;
    while ((m = routerLinkRegex.exec(menuText)) !== null) {
      menuItems.push({
        route: m[1],
        source: 'WEB/src/app/shared/layout/app.menu.service.ts',
        filteringMechanism: 'MenuResolver (GET /api/v1/Usuario/ObterMenu) + AppMenuComponent.filterMenu',
      });
    }
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    summary: {
      routeFilesScanned: routeFiles.length,
      routesCount: routes.length,
      routesWithDirectClaims: routes.filter((r) => r.directClaims.length > 0).length,
      routesWithInheritedClaims: routes.filter((r) => r.inheritedClaims.length > 0).length,
      uiConditionalUsagesCount: uiUsages.length,
      menuItemsCount: menuItems.length,
      guards: [
        { name: 'DefaultGuard', file: 'WEB/src/app/core/guards/default.guard.ts' },
        { name: 'BaseGuard', file: 'WEB/src/app/core/guards/base.guard.ts' },
        {
          name: 'monitoramentoCentralGuard',
          file: 'WEB/src/app/features/configuracao/monitoramento/guards/monitoramento-central.guard.ts',
        },
        {
          name: 'ImportacoesAcessoGuard',
          file: 'WEB/src/app/features/documentos/guards/importacoes-acesso.guard.ts',
        },
        {
          name: 'MenuDashboardGuard',
          file: 'WEB/src/app/features/gestao/dashboard-geral/guards/dashboard-menu.guard.ts',
        },
      ],
      customDirectivesCount: 0,
    },
    routes,
    uiUsages,
    menuItems,
  };

  fs.mkdirSync(SECURITY_GENERATED_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(SECURITY_GENERATED_DIR, 'web-authorization.json'),
    JSON.stringify(payload, null, 2),
  );

  return payload;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('scan-web-authorization.mjs')
) {
  const res = scanWebAuthorization();
  console.log(
    `[docs:auth:web] OK: ${res.summary.routesCount} rotas, ${res.summary.routesWithDirectClaims} com claims diretas, ${res.summary.uiConditionalUsagesCount} usos condicionais na UI, ${res.summary.menuItemsCount} itens de menu.`,
  );
}
