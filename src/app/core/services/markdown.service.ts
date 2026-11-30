import { Injectable } from '@angular/core';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import csharp from 'highlight.js/lib/languages/csharp';
import json from 'highlight.js/lib/languages/json';
import plaintext from 'highlight.js/lib/languages/plaintext';
import powershell from 'highlight.js/lib/languages/powershell';
import scss from 'highlight.js/lib/languages/scss';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import { Marked, Renderer } from 'marked';
import type { RenderedSegment } from '../../shared/models/markdown-segment.model';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('cs', csharp);
hljs.registerLanguage('json', json);
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('text', plaintext);
hljs.registerLanguage('powershell', powershell);
hljs.registerLanguage('ps1', powershell);
hljs.registerLanguage('scss', scss);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

@Injectable({ providedIn: 'root' })
export class MarkdownService {
  private readonly marked: Marked;

  constructor() {
    const sanitizeHref = (href: string): string | null => this.sanitizeHref(href);
    const escapeHtml = (value: string): string => this.escapeHtml(value);

    const renderer = new Renderer();

    renderer.heading = function (this: Renderer, { tokens, depth }) {
      const rendered = this.parser.parseInline(tokens);
      const plain = rendered.replace(/<[^>]+>/g, '');
      const id = slugifyHeading(plain);
      return `<h${depth} id="${id}">${rendered}</h${depth}>`;
    };

    renderer.code = function ({ text, lang }) {
      const language = (lang ?? 'text').trim().toLowerCase();
      const highlighted = hljs.getLanguage(language)
        ? hljs.highlight(text, { language }).value
        : escapeHtml(text);

      const safeLang = escapeHtml(language || 'text');
      const encoded = encodeURIComponent(text);

      return `<div class="zd-code-block"><div class="zd-code-header"><span>${safeLang}</span><button type="button" class="zd-copy-btn" data-copy="${encoded}">Copiar</button></div><pre><code class="hljs language-${safeLang}">${highlighted}</code></pre></div>`;
    };

    renderer.table = function (this: Renderer, token) {
      const defaultHtml = Renderer.prototype.table.call(this, token);
      return `<div class="zd-table-wrap">${defaultHtml}</div>`;
    };

    renderer.link = function (this: Renderer, { href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      const safeHref = sanitizeHref(href ?? '');
      if (!safeHref) {
        return `<span>${label}</span>`;
      }
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      const isExternal = /^https?:\/\//i.test(safeHref);
      const externalAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(safeHref)}"${titleAttr}${externalAttrs}>${label}</a>`;
    };

    this.marked = new Marked({
      gfm: true,
      breaks: false,
      renderer,
    });
  }

  renderSegments(markdown: string): RenderedSegment[] {
    const segments: RenderedSegment[] = [];
    const mermaidRegex = /```mermaid(?:\s+([^\n]+))?\r?\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = mermaidRegex.exec(markdown)) !== null) {
      const before = markdown.slice(lastIndex, match.index).trim();
      if (before) {
        segments.push({ kind: 'html', content: this.renderSafeHtml(before) });
      }
      segments.push({
        kind: 'mermaid',
        diagramTitle: match[1]?.trim() || undefined,
        content: match[2].trim(),
      });
      lastIndex = match.index + match[0].length;
    }

    const tail = markdown.slice(lastIndex).trim();
    if (tail) {
      segments.push({ kind: 'html', content: this.renderSafeHtml(tail) });
    }

    return segments;
  }

  renderSafeHtml(markdown: string): string {
    const rawHtml = this.marked.parse(markdown, { async: false });
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: [
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'p',
        'a',
        'ul',
        'ol',
        'li',
        'strong',
        'em',
        'code',
        'pre',
        'blockquote',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'div',
        'span',
        'button',
        'hr',
        'br',
      ],
      ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class', 'id', 'type', 'data-copy'],
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
    });
  }

  private sanitizeHref(href: string): string | null {
    const trimmed = href.trim();
    if (!trimmed) {
      return null;
    }
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:')
    ) {
      return null;
    }
    return trimmed;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
