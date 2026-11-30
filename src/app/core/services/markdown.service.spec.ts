import { TestBed } from '@angular/core/testing';
import { MarkdownService, slugifyHeading } from './markdown.service';

describe('MarkdownService', () => {
  let service: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MarkdownService);
  });

  it('slugifies accented headings consistently', () => {
    expect(slugifyHeading('Visão Geral da Arquitetura')).toBe('visao-geral-da-arquitetura');
  });

  it('splits prose and mermaid blocks into separate segments', () => {
    const md = `## Fluxo\n\nTexto inicial.\n\n\`\`\`mermaid Diagrama C4\nflowchart LR\n  A --> B\n\`\`\`\n\nTexto final.`;
    const segments = service.renderSegments(md);
    expect(segments.length).toBe(3);
    expect(segments[0].kind).toBe('html');
    expect(segments[1].kind).toBe('mermaid');
    expect(segments[1].diagramTitle).toBe('Diagrama C4');
    expect(segments[1].content).toContain('flowchart LR');
    expect(segments[2].kind).toBe('html');
  });

  it('strips script tags and blocks javascript: URLs', () => {
    const malicious = `Texto <script>alert(1)</script> [clique](javascript:alert(2))`;
    const html = service.renderSafeHtml(malicious);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
  });
});
