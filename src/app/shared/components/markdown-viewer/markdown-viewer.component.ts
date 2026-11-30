import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { MarkdownService } from '../../../core/services/markdown.service';
import type { RenderedSegment, TrustedSegment } from '../../models/markdown-segment.model';
import { MermaidDiagramComponent } from '../mermaid-diagram/mermaid-diagram.component';

@Component({
  selector: 'zd-markdown-viewer',
  standalone: true,
  imports: [MermaidDiagramComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './markdown-viewer.component.html',
  styleUrl: './markdown-viewer.component.scss',
})
export class MarkdownViewerComponent {
  readonly markdown = input.required<string>();

  private readonly markdownService = inject(MarkdownService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);

  readonly segments = computed<TrustedSegment[]>(() => {
    const raw: RenderedSegment[] = this.markdownService.renderSegments(this.markdown());
    return raw.map((seg) => {
      if (seg.kind === 'mermaid') {
        return {
          kind: 'mermaid',
          mermaidCode: seg.content,
          diagramTitle: seg.diagramTitle,
        };
      }
      return {
        kind: 'html',
        safeHtml: this.sanitizer.bypassSecurityTrustHtml(seg.content),
      };
    });
  });

  onContainerClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    const copyBtn = target.closest<HTMLButtonElement>('button.zd-copy-btn');
    if (copyBtn) {
      const encoded = copyBtn.getAttribute('data-copy') ?? '';
      const text = decodeURIComponent(encoded);
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(text);
        copyBtn.textContent = 'Copiado';
        setTimeout(() => {
          copyBtn.textContent = 'Copiar';
        }, 1600);
      }
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link) {
      const href = link.getAttribute('href') ?? '';
      if (href.startsWith('/') && !href.startsWith('//')) {
        event.preventDefault();
        void this.router.navigateByUrl(href);
      }
    }
  }
}
