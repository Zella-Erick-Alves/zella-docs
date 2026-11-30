import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDocs } from './docs-build.mjs';
import { checkDocs } from './docs-check.mjs';
import {
  detectSecrets,
  extractMermaidBlocks,
  extractToc,
  parseFrontmatter,
  validateMermaidBlock,
} from './lib.mjs';

test('parseFrontmatter extracts YAML metadata and Markdown body', () => {
  const sample = `---\nid: test-page\ntitle: Teste\nsection: inicio\norder: 1\n---\n\n## Seção\nConteúdo`;
  const { data, body } = parseFrontmatter(sample);
  assert.equal(data.id, 'test-page');
  assert.equal(data.title, 'Teste');
  assert.match(body, /## Seção/);
});

test('extractToc captures h2 and h3 outside code fences', () => {
  const md = `## Título Um\n\`\`\`md\n## Ignorado\n\`\`\`\n### Subtítulo Dois`;
  const toc = extractToc(md);
  assert.equal(toc.length, 2);
  assert.equal(toc[0].id, 'titulo-um');
  assert.equal(toc[1].level, 3);
});

test('validateMermaidBlock accepts valid flowchart and rejects unsafe script', () => {
  assert.deepEqual(validateMermaidBlock('flowchart LR\n  A --> B'), []);
  const bad = validateMermaidBlock('flowchart LR\n  A["<script>alert(1)</script>"] --> B');
  assert.ok(bad.length > 0);
  const unknown = validateMermaidBlock('unknownDiagram\n  A --> B');
  assert.ok(unknown.length > 0);
});

test('detectSecrets flags hardcoded passwords and javascript links', () => {
  assert.ok(detectSecrets('Server=x;Password=SuperSecret123;').length > 0);
  assert.ok(detectSecrets('[bad](javascript:alert(1))').length > 0);
  assert.equal(detectSecrets('Texto técnico seguro sem credenciais.').length, 0);
});

test('extractMermaidBlocks extracts titled mermaid blocks', () => {
  const blocks = extractMermaidBlocks('```mermaid Meu Fluxo\nflowchart TD\nA --> B\n```');
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].title, 'Meu Fluxo');
});

test('buildDocs and checkDocs succeed on repository content', () => {
  const build = buildDocs();
  assert.ok(build.pages >= 10);
  assert.ok(build.searchEntries >= 30);

  const check = checkDocs();
  assert.deepEqual(check.errors, []);
});
