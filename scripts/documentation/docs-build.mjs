import fs from 'node:fs';
import path from 'node:path';
import {
  CATALOGS_DIR,
  INVENTORY_DIR,
  PUBLIC_DOCS_DIR,
  SECTION_CONFIG,
  extractMermaidBlocks,
  extractToc,
  listMarkdownFiles,
  parseFrontmatter,
  readJson,
  stripMarkdownForSearch,
} from './lib.mjs';

export function buildDocs() {
  const sourceState = readJson(path.join(INVENTORY_DIR, 'source-state.json'));
  const files = listMarkdownFiles();

  fs.rmSync(PUBLIC_DOCS_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(PUBLIC_DOCS_DIR, 'pages'), { recursive: true });
  fs.mkdirSync(path.join(PUBLIC_DOCS_DIR, 'catalogs'), { recursive: true });

  const parsedPages = [];
  let inlineDiagramCount = 0;

  for (const filePath of files) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const { data, body } = parseFrontmatter(raw);
    if (!data || !data.id) {
      throw new Error(`Frontmatter inválido em ${filePath}`);
    }
    const sectionMeta = SECTION_CONFIG[data.section] ?? {
      label: data.section,
      order: 99,
      icon: 'file-text',
    };
    const toc = extractToc(body);
    inlineDiagramCount += extractMermaidBlocks(body).length;

    parsedPages.push({
      id: data.id,
      title: data.title,
      section: data.section,
      sectionLabel: sectionMeta.label,
      sectionOrder: sectionMeta.order,
      order: Number(data.order ?? 99),
      summary: data.summary ?? '',
      tags: Array.isArray(data.tags) ? data.tags : [],
      status: data.status ?? 'pending-review',
      audience: data.audience ?? 'internal',
      sources: Array.isArray(data.sources) ? data.sources : [],
      related: Array.isArray(data.related) ? data.related : [],
      route: `/docs/${data.id}`,
      markdown: body,
      toc,
    });
  }

  parsedPages.sort((a, b) => a.sectionOrder - b.sectionOrder || a.order - b.order);

  // Build section tree
  const sectionMap = new Map();
  for (const page of parsedPages) {
    if (!sectionMap.has(page.section)) {
      const cfg = SECTION_CONFIG[page.section] ?? {
        label: page.section,
        order: 99,
        icon: 'file-text',
      };
      sectionMap.set(page.section, {
        key: page.section,
        label: cfg.label,
        order: cfg.order,
        icon: cfg.icon,
        items: [],
      });
    }
    sectionMap.get(page.section).items.push({
      id: page.id,
      title: page.title,
      section: page.section,
      sectionLabel: page.sectionLabel,
      order: page.order,
      summary: page.summary,
      tags: page.tags,
      status: page.status,
      audience: page.audience,
      route: page.route,
    });
  }

  const sections = Array.from(sectionMap.values()).sort((a, b) => a.order - b.order);

  // Write individual page payloads with prev/next links
  parsedPages.forEach((page, index) => {
    const prev = index > 0 ? parsedPages[index - 1] : null;
    const next = index < parsedPages.length - 1 ? parsedPages[index + 1] : null;
    const payload = {
      id: page.id,
      title: page.title,
      section: page.section,
      sectionLabel: page.sectionLabel,
      order: page.order,
      summary: page.summary,
      tags: page.tags,
      status: page.status,
      audience: page.audience,
      markdown: page.markdown,
      toc: page.toc,
      sources: page.sources,
      related: page.related,
      prev: prev ? { id: prev.id, title: prev.title, route: prev.route } : null,
      next: next ? { id: next.id, title: next.title, route: next.route } : null,
    };
    fs.writeFileSync(
      path.join(PUBLIC_DOCS_DIR, 'pages', `${page.id}.json`),
      JSON.stringify(payload, null, 2),
    );
  });

  // Copy catalogs
  const modules = readJson(path.join(CATALOGS_DIR, 'modules.json'));
  const adrs = readJson(path.join(CATALOGS_DIR, 'adrs.json'));
  const endpoints = readJson(path.join(CATALOGS_DIR, 'endpoints.json'));
  const diagrams = readJson(path.join(CATALOGS_DIR, 'diagrams.json'));

  for (const [name, data] of [
    ['modules.json', modules],
    ['adrs.json', adrs],
    ['endpoints.json', endpoints],
    ['diagrams.json', diagrams],
  ]) {
    fs.writeFileSync(path.join(PUBLIC_DOCS_DIR, 'catalogs', name), JSON.stringify(data, null, 2));
  }

  // Copy generated security catalogs if present
  const securityGenDir = path.join(INVENTORY_DIR, '..', 'generated', 'security');
  const publicSecurityDir = path.join(PUBLIC_DOCS_DIR, 'security');
  let securityClaims = [];
  let securityFindings = [];
  if (fs.existsSync(securityGenDir)) {
    fs.mkdirSync(publicSecurityDir, { recursive: true });
    for (const fileName of [
      'claims-catalog.json',
      'web-authorization.json',
      'api-authorization.json',
      'authorization-matrix.json',
      'authorization-findings.json',
    ]) {
      const src = path.join(securityGenDir, fileName);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(publicSecurityDir, fileName));
      }
    }
    if (fs.existsSync(path.join(securityGenDir, 'claims-catalog.json'))) {
      securityClaims = readJson(path.join(securityGenDir, 'claims-catalog.json'));
    }
    if (fs.existsSync(path.join(securityGenDir, 'authorization-findings.json'))) {
      securityFindings = readJson(path.join(securityGenDir, 'authorization-findings.json'));
    }
  }

  // Build search index across pages, modules, ADRs and endpoints
  const searchIndex = [
    ...parsedPages.map((p) => ({
      id: `page:${p.id}`,
      title: p.title,
      category: p.sectionLabel,
      kind: 'page',
      route: p.route,
      summary: p.summary,
      tags: p.tags,
      headings: p.toc.map((t) => t.text),
      body: stripMarkdownForSearch(p.markdown),
      status: p.status,
    })),
    ...modules.map((m) => ({
      id: `module:${m.id}`,
      title: m.name,
      category: `Módulo · ${m.domainArea}`,
      kind: 'module',
      route: '/explorar/modulos',
      summary: m.description,
      tags: [...m.dependencies, ...(m.webFeature?.subfeatures ?? [])],
      headings: m.apiEndpoints?.sampleRoutes ?? [],
      body: `${m.description} ${m.dataLayer.notes} ${m.dataLayer.outboxOrWorkers.join(' ')}`,
      status: m.status,
    })),
    ...adrs.map((a) => ({
      id: `adr:${a.id}`,
      title: `${a.id} — ${a.title}`,
      category: a.kind === 'adr' ? 'ADR' : 'Proposta',
      kind: 'adr',
      route: '/engenharia/decisoes',
      summary: a.summary,
      tags: a.impactedAreas,
      headings: [a.statusLabel],
      body: `${a.summary} ${a.divergenceNote ?? ''} ${a.sourcePath}`,
      status: a.status,
    })),
    ...endpoints.map((ep) => ({
      id: `endpoint:${ep.module}`,
      title: `Endpoints ${ep.module} (${ep.version})`,
      category: 'API Endpoints',
      kind: 'endpoint',
      route: '/explorar/endpoints',
      summary: ep.notes,
      tags: ep.baseRoutes,
      headings: ep.baseRoutes,
      body: `${ep.authPolicy} ${ep.notes} ${ep.sourcePath}`,
    })),
    ...securityClaims.map((c) => ({
      id: `claim:${c.id}`,
      title: `Permissão ${c.name} (${c.type})`,
      category: `Segurança · ${c.module}`,
      kind: 'spec',
      route: '/seguranca/claims',
      summary: `WEB: ${c.webUsageCount} usos · API: ${c.apiUsageCount} usos · Ações: ${c.acceptedValues.join(', ')}`,
      tags: [c.name, c.type, c.module, ...c.acceptedValues],
      headings: [c.origin],
      body: `${c.name} ${c.module} ${c.origin} ${c.acceptedValues.join(' ')}`,
      status: c.status,
    })),
    ...securityFindings.map((f) => ({
      id: `finding:${f.id}`,
      title: `[${f.severity}] ${f.title}`,
      category: 'Segurança · Divergências',
      kind: 'spec',
      route: '/seguranca/divergencias',
      summary: f.description,
      tags: [f.severity, f.category],
      headings: [f.evidence],
      body: `${f.description} ${f.impact} ${f.recommendation} ${f.evidence}`,
    })),
  ];

  fs.writeFileSync(
    path.join(PUBLIC_DOCS_DIR, 'search-index.json'),
    JSON.stringify(searchIndex, null, 2),
  );

  // Build manifest
  const manifest = {
    metadata: {
      ...sourceState,
      generatedAt: new Date().toISOString(),
      pageCount: parsedPages.length,
      diagramCount: Math.max(inlineDiagramCount, diagrams.length),
      moduleCount: modules.length,
      adrCount: adrs.length,
      endpointModuleCount: endpoints.length,
    },
    sections,
    pages: parsedPages.map((p) => ({
      id: p.id,
      title: p.title,
      section: p.section,
      sectionLabel: p.sectionLabel,
      order: p.order,
      summary: p.summary,
      tags: p.tags,
      status: p.status,
      audience: p.audience,
      route: p.route,
    })),
  };

  fs.writeFileSync(path.join(PUBLIC_DOCS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  return {
    pages: parsedPages.length,
    searchEntries: searchIndex.length,
    diagrams: diagrams.length,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('docs-build.mjs')) {
  const result = buildDocs();
  console.log(
    `[docs:build] OK: ${result.pages} páginas, ${result.searchEntries} itens indexados na busca, ${result.diagrams} diagramas na galeria.`,
  );
}
