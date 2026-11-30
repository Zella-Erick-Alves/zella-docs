import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  INVENTORY_DIR,
  listMarkdownFiles,
  parseFrontmatter,
  readJson,
  resolveZellaSourcePath,
} from './lib.mjs';

function runGit(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

export function scanSource(options = {}) {
  const sourcePath = options.sourcePath ?? resolveZellaSourcePath();
  const statePath = path.join(INVENTORY_DIR, 'source-state.json');
  const recorded = readJson(statePath);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Repositório ZELLA não encontrado em: ${sourcePath}`);
  }

  const currentCommit = runGit(sourcePath, ['rev-parse', 'HEAD']);
  const currentBranch = runGit(sourcePath, ['rev-parse', '--abbrev-ref', 'HEAD']);

  let changedFiles = [];
  if (recorded.sourceCommit && recorded.sourceCommit !== currentCommit) {
    try {
      const diffOut = runGit(sourcePath, [
        'diff',
        '--name-only',
        `${recorded.sourceCommit}..${currentCommit}`,
      ]);
      changedFiles = diffOut ? diffOut.split(/\r?\n/).filter(Boolean) : [];
    } catch {
      changedFiles = [];
    }
  }

  const impactedPages = [];
  for (const filePath of listMarkdownFiles()) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const { data } = parseFrontmatter(raw);
    if (!data || !Array.isArray(data.sources)) continue;
    const matched = changedFiles.filter((cf) =>
      data.sources.some((s) => {
        const normSource = String(s.path).replace(/\\/g, '/').replace(/\/$/, '');
        return cf === normSource || cf.startsWith(`${normSource}/`);
      }),
    );
    if (matched.length > 0) {
      impactedPages.push({ id: data.id, title: data.title, matchedFiles: matched });
    }
  }

  const reportLines = [
    '# Relatório de Drift — ZELLA Docs',
    '',
    `- **Data do scan:** ${new Date().toISOString().slice(0, 10)}`,
    `- **Repositório fonte:** \`${sourcePath}\``,
    `- **Commit documentado:** \`${recorded.sourceCommit}\` (${recorded.sourceBranch})`,
    `- **Commit atual observado:** \`${currentCommit}\` (${currentBranch})`,
    `- **Arquivos alterados desde o commit documentado:** ${changedFiles.length}`,
    '',
    '## Páginas Potencialmente Desatualizadas',
    '',
    impactedPages.length === 0
      ? 'Nenhuma página com referências impactadas detectada.'
      : impactedPages
          .map((p) => `- **${p.title}** (\`${p.id}\`): ${p.matchedFiles.map((f) => `\`${f}\``).join(', ')}`)
          .join('\n'),
    '',
    '> Este relatório não sobrescreve conteúdo editorial em `docs/content/`. Revise manualmente as páginas listadas antes de atualizar o status.',
    '',
  ];

  fs.writeFileSync(path.join(INVENTORY_DIR, 'drift-report.md'), reportLines.join('\n'));

  return {
    sourcePath,
    recordedCommit: recorded.sourceCommit,
    currentCommit,
    currentBranch,
    changedFilesCount: changedFiles.length,
    impactedPages,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('docs-scan.mjs')) {
  const res = scanSource();
  console.log(
    `[docs:scan] OK: commit atual ${res.currentCommit.slice(0, 8)} (${res.currentBranch}), ${res.changedFilesCount} arquivos alterados, ${res.impactedPages.length} páginas potencialmente impactadas.`,
  );
}
