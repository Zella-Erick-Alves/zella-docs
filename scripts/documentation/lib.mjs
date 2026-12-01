import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..', '..');
export const CONTENT_DIR = path.join(ROOT_DIR, 'docs', 'content');
export const CATALOGS_DIR = path.join(ROOT_DIR, 'docs', 'catalogs');
export const INVENTORY_DIR = path.join(ROOT_DIR, 'docs', 'inventory');
export const PUBLIC_DOCS_DIR = path.join(ROOT_DIR, 'public', 'docs');

export const SECTION_CONFIG = {
  inicio: { label: 'Início', order: 1, icon: 'book' },
  arquitetura: { label: 'Arquitetura', order: 2, icon: 'layers' },
  frontend: { label: 'Frontend', order: 3, icon: 'code' },
  backend: { label: 'Backend', order: 4, icon: 'cpu' },
  integracoes: { label: 'Integrações', order: 5, icon: 'activity' },
  observabilidade: { label: 'Observabilidade', order: 6, icon: 'activity' },
  seguranca: { label: 'Segurança', order: 7, icon: 'shield' },
  devops: { label: 'DevOps', order: 8, icon: 'terminal' },
  qualidade: { label: 'Qualidade', order: 9, icon: 'check' },
  engenharia: { label: 'Engenharia', order: 10, icon: 'git-branch' },
};

export const VALID_STATUSES = new Set(['verified', 'partial', 'proposed', 'pending-review']);
export const VALID_MERMAID_STARTS = [
  'flowchart',
  'graph',
  'sequenceDiagram',
  'stateDiagram',
  'stateDiagram-v2',
  'classDiagram',
  'erDiagram',
  'xychart-beta',
];

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function parseFrontmatter(rawContent) {
  const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: null, body: rawContent };
  }
  const data = YAML.parse(match[1]);
  return { data, body: match[2].trim() };
}

export function extractToc(markdown) {
  const toc = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{2,3})\s+(.+)$/);
    if (m) {
      const level = m[1].length;
      const text = m[2].replace(/[`*_~]/g, '').trim();
      toc.push({ id: slugify(text), text, level });
    }
  }
  return toc;
}

export function extractMermaidBlocks(markdown) {
  const blocks = [];
  const regex = /```mermaid(?:[ \t]+([^\r\n]+))?\r?\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(markdown)) !== null) {
    blocks.push({
      title: match[1]?.trim() || '',
      code: match[2].trim(),
    });
  }
  return blocks;
}

export function validateMermaidBlock(code) {
  const errors = [];
  const lines = code
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));

  if (lines.length === 0) {
    errors.push('Bloco Mermaid vazio.');
    return errors;
  }

  const first = lines[0];
  const hasValidHeader = VALID_MERMAID_STARTS.some((prefix) => first.startsWith(prefix));
  if (!hasValidHeader) {
    errors.push(`Tipo de diagrama Mermaid inválido ou não suportado: "${first}".`);
  }

  if (/<script|javascript:|onclick=|onerror=/i.test(code)) {
    errors.push('Conteúdo potencialmente inseguro detectado no diagrama Mermaid.');
  }

  return errors;
}

export function stripMarkdownForSearch(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectSecrets(content) {
  const findings = [];
  const patterns = [
    { name: 'Connection string com senha', regex: /Password\s*=\s*[^;\s"'`]{4,}/i },
    { name: 'Chave privada PEM', regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
    { name: 'Token Bearer literal', regex: /Bearer\s+[A-Za-z0-9\-_]{25,}\.[A-Za-z0-9\-_]{15,}/ },
    { name: 'Link javascript:', regex: /\(javascript:/i },
  ];
  for (const p of patterns) {
    if (p.regex.test(content)) {
      findings.push(p.name);
    }
  }
  return findings;
}

export function listMarkdownFiles(dir = CONTENT_DIR) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => path.join(dir, f));
}

export function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function resolveZellaSourcePath(argv = process.argv.slice(2)) {
  const idx = argv.indexOf('--source');
  if (idx >= 0 && argv[idx + 1]) {
    return path.resolve(argv[idx + 1]);
  }
  if (process.env['ZELLA_SOURCE_PATH']) {
    return path.resolve(process.env['ZELLA_SOURCE_PATH']);
  }
  return path.resolve(ROOT_DIR, '..', 'ZELLA');
}
