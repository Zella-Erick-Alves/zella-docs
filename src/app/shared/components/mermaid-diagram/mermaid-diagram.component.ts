import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ThemeService } from '../../../core/services/theme.service';
import type { ThemeMode } from '../../../core/types/theme-mode.types';
import { IconComponent } from '../icon/icon.component';

let diagramSequence = 0;

@Component({
  selector: 'zd-mermaid-diagram',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mermaid-diagram.component.html',
  styleUrl: './mermaid-diagram.component.scss',
})
export class MermaidDiagramComponent {
  readonly code = input.required<string>();
  readonly title = input<string | undefined>(undefined);
  readonly accessibleSummary = input<string | undefined>(undefined);

  private readonly themeService = inject(ThemeService);
  private readonly canvasRef = viewChild<ElementRef<HTMLDivElement>>('canvasRef');
  private readonly modalCanvasRef = viewChild<ElementRef<HTMLDivElement>>('modalCanvasRef');

  readonly error = signal<string | null>(null);
  readonly expanded = signal(false);
  readonly copied = signal(false);
  readonly zoom = signal(1);
  readonly renderedSvg = signal('');
  protected readonly Math = Math;

  constructor() {
    effect(() => {
      const source = this.code();
      const mode = this.themeService.theme();
      const canvas = this.canvasRef()?.nativeElement;
      if (!canvas || !source.trim()) {
        return;
      }
      void this.renderMermaid(source, mode, canvas);
    });

    effect(() => {
      const isExpanded = this.expanded();
      const svg = this.renderedSvg();
      const modalCanvas = this.modalCanvasRef()?.nativeElement;
      if (isExpanded && modalCanvas && svg) {
        modalCanvas.innerHTML = svg;
      }
    });
  }

  openExpanded(): void {
    this.zoom.set(1);
    this.expanded.set(true);
  }

  zoomIn(): void {
    this.zoom.update((v) => Math.min(2.5, +(v + 0.2).toFixed(2)));
  }

  zoomOut(): void {
    this.zoom.update((v) => Math.max(0.5, +(v - 0.2).toFixed(2)));
  }

  copySource(): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(this.code());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  private async renderMermaid(
    source: string,
    mode: ThemeMode,
    container: HTMLDivElement,
  ): Promise<void> {
    try {
      this.error.set(null);
      const mermaidModule = await import('mermaid');
      const mermaid = mermaidModule.default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: mode === 'dark' ? 'dark' : 'default',
        fontFamily: 'Inter, Segoe UI, Roboto, sans-serif',
      });
      const renderId = `zd-mermaid-${++diagramSequence}`;
      const { svg } = await mermaid.render(renderId, source);
      container.innerHTML = svg;
      this.renderedSvg.set(svg);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro desconhecido ao renderizar Mermaid.';
      this.error.set(message);
      container.innerHTML = '';
      this.renderedSvg.set('');
    }
  }
}
