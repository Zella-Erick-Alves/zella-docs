import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const require = createRequire(path.join(ROOT_DIR, 'package.json'));
const ts = require('typescript');

const TYPE_ALLOWED_SUFFIXES = [
  '.model.ts',
  '.types.ts',
  '.contract.ts',
  '.enum.ts',
  '.d.ts',
  '.spec.ts',
];

function collectTsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

function getFeatureName(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  const match = norm.match(/^src\/app\/features\/([^/]+)\//);
  return match ? match[1] : null;
}

function isTypeFile(filePath) {
  return TYPE_ALLOWED_SUFFIXES.some((suffix) => filePath.endsWith(suffix));
}

export function analyzeSourceFile(filePath, sourceText, options = {}) {
  const violations = [];
  const checkDiskFiles = options.checkDiskFiles ?? true;
  const rootDir = options.rootDir ?? ROOT_DIR;
  const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true);
  const imports = [];

  const allowTypes = isTypeFile(filePath);
  const currentFeature = getFeatureName(relPath);

  function addViolation(rule, message, node) {
    const pos = node ? sf.getLineAndCharacterOfPosition(node.getStart(sf)) : { line: 0 };
    violations.push({
      file: relPath,
      line: pos.line + 1,
      rule,
      message,
    });
  }

  function visit(node) {
    // 1. Forbid named interfaces & type aliases outside dedicated model/type files
    if (!allowTypes && (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node))) {
      const kind = ts.isInterfaceDeclaration(node) ? 'interface' : 'type';
      addViolation(
        'separate-models',
        `Declaração nomeada "${kind} ${node.name.text}" deve ser movida para um arquivo *.model.ts ou *.types.ts.`,
        node,
      );
    }

    // 2. Inspect @Component decorators
    if (ts.isDecorator(node) && ts.isCallExpression(node.expression)) {
      const expr = node.expression;
      if (
        ts.isIdentifier(expr.expression) &&
        expr.expression.text === 'Component' &&
        expr.arguments.length === 1 &&
        ts.isObjectLiteralExpression(expr.arguments[0])
      ) {
        const obj = expr.arguments[0];
        let hasTemplateUrl = false;
        let templateUrlValue = null;
        let hasStyleUrl = false;
        let styleUrls = [];
        let hasOnPush = false;

        for (const prop of obj.properties) {
          if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) continue;
          const propName = prop.name.text;

          if (propName === 'template') {
            addViolation(
              'no-inline-template',
              'Componente utiliza "template" inline. Extraia para arquivo .html externo com templateUrl.',
              prop,
            );
          }

          if (propName === 'styles') {
            addViolation(
              'no-inline-styles',
              'Componente utiliza "styles" inline. Extraia para arquivo .scss externo com styleUrl.',
              prop,
            );
          }

          if (propName === 'templateUrl' && ts.isStringLiteral(prop.initializer)) {
            hasTemplateUrl = true;
            templateUrlValue = prop.initializer.text;
          }

          if (propName === 'styleUrl' && ts.isStringLiteral(prop.initializer)) {
            hasStyleUrl = true;
            styleUrls.push(prop.initializer.text);
          }

          if (propName === 'styleUrls' && ts.isArrayLiteralExpression(prop.initializer)) {
            hasStyleUrl = prop.initializer.elements.length > 0;
            for (const el of prop.initializer.elements) {
              if (ts.isStringLiteral(el)) styleUrls.push(el.text);
            }
          }

          if (propName === 'changeDetection' && prop.initializer.getText(sf).includes('OnPush')) {
            hasOnPush = true;
          }
        }

        if (!hasTemplateUrl) {
          addViolation(
            'require-template-url',
            'Componente @Component deve declarar templateUrl apontando para um arquivo .html externo.',
            obj,
          );
        }

        if (!hasStyleUrl) {
          addViolation(
            'require-style-url',
            'Componente @Component deve declarar styleUrl ou styleUrls apontando para arquivo .scss externo.',
            obj,
          );
        }

        if (!hasOnPush) {
          addViolation(
            'require-on-push',
            'Componente @Component deve declarar changeDetection: ChangeDetectionStrategy.OnPush.',
            obj,
          );
        }

        if (checkDiskFiles && templateUrlValue) {
          const baseName = path.basename(filePath, '.ts');
          const expectedHtml = `./${baseName}.html`;
          if (templateUrlValue !== expectedHtml) {
            addViolation(
              'matching-component-filenames',
              `templateUrl "${templateUrlValue}" diverge do nome-base esperado "${expectedHtml}".`,
              obj,
            );
          }
          const resolvedHtml = path.resolve(path.dirname(filePath), templateUrlValue);
          if (!fs.existsSync(resolvedHtml)) {
            addViolation(
              'missing-template-file',
              `Arquivo de template não encontrado: ${templateUrlValue}.`,
              obj,
            );
          }
        }

        if (checkDiskFiles && styleUrls.length > 0) {
          const baseName = path.basename(filePath, '.ts');
          const expectedScss = `./${baseName}.scss`;
          for (const sUrl of styleUrls) {
            if (sUrl !== expectedScss) {
              addViolation(
                'matching-component-filenames',
                `styleUrl "${sUrl}" diverge do nome-base esperado "${expectedScss}".`,
                obj,
              );
            }
            const resolvedScss = path.resolve(path.dirname(filePath), sUrl);
            if (!fs.existsSync(resolvedScss)) {
              addViolation(
                'missing-style-file',
                `Arquivo de estilo não encontrado: ${sUrl}.`,
                obj,
              );
            }
          }
        }
      }
    }

    // 3. Collect relative imports & check cross-feature boundaries
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      if (spec.startsWith('.')) {
        const resolved = path.resolve(path.dirname(filePath), spec);
        const resolvedRel = path.relative(rootDir, resolved).replace(/\\/g, '/');
        imports.push(resolvedRel);

        if (currentFeature) {
          const targetFeature = getFeatureName(`${resolvedRel}.ts`);
          if (targetFeature && targetFeature !== currentFeature) {
            addViolation(
              'feature-boundary',
              `Feature "${currentFeature}" não deve importar diretamente arquivos internos da feature "${targetFeature}" (${spec}).`,
              node,
            );
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
  return { relPath, violations, imports };
}

export function checkArchitecture(rootDir = ROOT_DIR) {
  const appDir = path.join(rootDir, 'src', 'app');
  const files = collectTsFiles(appDir);
  const allViolations = [];
  const graph = new Map();

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    const result = analyzeSourceFile(filePath, content, { checkDiskFiles: true, rootDir });
    allViolations.push(...result.violations);
    const key = result.relPath.replace(/\.ts$/, '');
    graph.set(key, result.imports);
  }

  // Detect circular dependencies
  const visited = new Set();
  const stack = new Set();
  function dfs(node, trail) {
    if (stack.has(node)) {
      allViolations.push({
        file: `${node}.ts`,
        line: 1,
        rule: 'no-circular-deps',
        message: `Dependência circular detectada: ${[...trail, node].join(' -> ')}`,
      });
      return;
    }
    if (visited.has(node)) return;
    visited.add(node);
    stack.add(node);
    for (const next of graph.get(node) ?? []) {
      if (graph.has(next)) {
        dfs(next, [...trail, node]);
      }
    }
    stack.delete(node);
  }

  for (const key of graph.keys()) {
    dfs(key, []);
  }

  return { filesChecked: files.length, violations: allViolations };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('architecture-check.mjs')
) {
  const { filesChecked, violations } = checkArchitecture();
  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`[architecture:check] ${v.file}:${v.line} [${v.rule}] ${v.message}`);
    }
    process.exit(1);
  }
  console.log(`[architecture:check] OK: ${filesChecked} arquivos TypeScript verificados sem violações.`);
}
