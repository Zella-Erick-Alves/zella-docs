import type { SafeHtml } from '@angular/platform-browser';

export interface RenderedSegment {
  kind: 'html' | 'mermaid';
  content: string;
  diagramTitle?: string;
}

export interface TrustedSegment {
  kind: 'html' | 'mermaid';
  safeHtml?: SafeHtml;
  mermaidCode?: string;
  diagramTitle?: string;
}
