import { buildDocs } from './docs-build.mjs';
import { checkDocs } from './docs-check.mjs';
import { scanSource } from './docs-scan.mjs';

const scan = scanSource();
console.log(
  `[docs:sync] Scan concluído (${scan.currentCommit.slice(0, 8)}, ${scan.changedFilesCount} alterações desde baseline).`,
);

const build = buildDocs();
console.log(
  `[docs:sync] Build concluído (${build.pages} páginas, ${build.searchEntries} itens no índice de busca).`,
);

const check = checkDocs();
if (check.errors.length > 0) {
  for (const err of check.errors) {
    console.error(`[docs:sync] ERROR: ${err}`);
  }
  process.exit(1);
}

console.log('[docs:sync] Validação aprovada sem sobrescrever conteúdo editorial.');
