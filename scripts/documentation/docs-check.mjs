import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  CATALOGS_DIR,
  SECTION_CONFIG,
  detectSecrets,
  extractMermaidBlocks,
  listMarkdownFiles,
  parseFrontmatter,
  readJson,
  resolveZellaSourcePath,
  validateMermaidBlock,
} from './lib.mjs';

const SourceRefSchema = z.object({
  path: z.string().min(1),
  symbol: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});

export const FrontmatterSchema = z.object({
  id: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'ID deve conter apenas letras minúsculas, números e hífens'),
  title: z.string().min(3),
  section: z.string().refine((s) => Boolean(SECTION_CONFIG[s]), 'Seção não registrada'),
  order: z.number().int().nonnegative(),
  summary: z.string().min(10),
  tags: z.array(z.string().min(1)).default([]),
  status: z.enum(['verified', 'partial', 'proposed', 'pending-review']),
  audience: z.enum(['internal', 'public']).default('internal'),
  sources: z.array(SourceRefSchema).default([]),
  related: z.array(z.string().min(1)).default([]),
  lastReviewed: z.string().optional(),
  sourceCommit: z.string().optional(),
});

export function checkDocs(options = {}) {
  const errors = [];
  const warnings = [];
  const only = options.only ?? 'all';
  const skipSourceCheck = options.skipSourceCheck ?? false;
  const zellaRoot = options.sourcePath ?? resolveZellaSourcePath();
  const hasZellaRepo = !skipSourceCheck && fs.existsSync(zellaRoot);

  const files = listMarkdownFiles();
  if (files.length === 0) {
    errors.push('Nenhum arquivo Markdown encontrado em docs/content/.');
  }

  const seenIds = new Set();
  const parsed = [];

  for (const filePath of files) {
    const relName = path.basename(filePath);
    const raw = fs.readFileSync(filePath, 'utf8');
    const { data, body } = parseFrontmatter(raw);

    if (!data) {
      errors.push(`${relName}: frontmatter YAML ausente ou inválido.`);
      continue;
    }

    if (only === 'all' || only === 'frontmatter') {
      const result = FrontmatterSchema.safeParse(data);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push(`${relName} [frontmatter.${issue.path.join('.')}]: ${issue.message}`);
        }
      }

      if (data.id) {
        if (seenIds.has(data.id)) {
          errors.push(`${relName} [duplicate-id]: ID duplicado "${data.id}".`);
        }
        seenIds.add(data.id);
      }

      if (!body || body.trim().length < 40) {
        errors.push(`${relName} [empty-body]: conteúdo Markdown vazio ou insuficiente.`);
      }

      for (const finding of detectSecrets(raw)) {
        errors.push(`${relName} [security]: possível problema de segurança (${finding}).`);
      }
    } else if (data.id) {
      seenIds.add(data.id);
    }

    if (only === 'all' || only === 'mermaid') {
      for (const block of extractMermaidBlocks(body)) {
        for (const mErr of validateMermaidBlock(block.code)) {
          errors.push(`${relName} [mermaid "${block.title}"]: ${mErr}`);
        }
      }
    }

    parsed.push({ relName, data, body });
  }

  if (only === 'all' || only === 'links') {
    for (const { relName, data, body } of parsed) {
      const linkRegex = /\]\(\/docs\/([a-zA-Z0-9_-]+)\)/g;
      let m;
      while ((m = linkRegex.exec(body)) !== null) {
        if (!seenIds.has(m[1])) {
          errors.push(`${relName} [broken-link]: link interno quebrado "/docs/${m[1]}".`);
        }
      }

      if (Array.isArray(data.related)) {
        for (const relId of data.related) {
          if (!seenIds.has(relId)) {
            errors.push(`${relName} [broken-related]: referência related quebrada "${relId}".`);
          }
        }
      }
    }
  }

  if (only === 'all' || only === 'references') {
    if (hasZellaRepo) {
      for (const { relName, data } of parsed) {
        if (!Array.isArray(data.sources)) continue;
        for (const src of data.sources) {
          if (!src?.path) continue;
          const resolved = path.join(zellaRoot, src.path);
          if (!fs.existsSync(resolved)) {
            errors.push(
              `${relName} [missing-source]: referência de código inexistente no ZELLA -> "${src.path}".`,
            );
          }
        }
      }
    } else {
      warnings.push(
        skipSourceCheck
          ? 'Validação física de referências no ZELLA desativada (--no-source-check).'
          : `Repositório ZELLA não encontrado em "${zellaRoot}"; validação física de paths em sources marcada como indisponível.`,
      );
    }
  }

  if (only === 'all' || only === 'mermaid' || only === 'links') {
    const diagramsPath = path.join(CATALOGS_DIR, 'diagrams.json');
    if (fs.existsSync(diagramsPath)) {
      const diagrams = readJson(diagramsPath);
      for (const d of diagrams) {
        if (only === 'all' || only === 'mermaid') {
          for (const mErr of validateMermaidBlock(d.mermaid ?? '')) {
            errors.push(`diagrams.json (${d.id}) [mermaid]: ${mErr}`);
          }
        }
        if ((only === 'all' || only === 'links') && d.docId && !seenIds.has(d.docId)) {
          errors.push(`diagrams.json (${d.id}) [broken-link]: docId inexistente "${d.docId}".`);
        }
      }
    }
  }

  return { errors, warnings, checkedPages: parsed.length, hasZellaRepo, only };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('docs-check.mjs')
) {
  const args = process.argv.slice(2);
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const only = onlyArg ? onlyArg.split('=')[1] : 'all';
  const skipSourceCheck = args.includes('--no-source-check');

  const result = checkDocs({ only, skipSourceCheck });
  for (const w of result.warnings) {
    console.warn(`[docs:check] WARN: ${w}`);
  }
  if (result.errors.length > 0) {
    for (const e of result.errors) {
      console.error(`[docs:check] ERROR: ${e}`);
    }
    process.exit(1);
  }
  console.log(
    `[docs:check:${only}] OK: ${result.checkedPages} páginas validadas (ZELLA refs: ${result.hasZellaRepo ? 'verificadas' : 'indisponível/pulado'}).`,
  );
}
