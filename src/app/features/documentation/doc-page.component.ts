import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import type { DocPagePayload } from './models/doc-page.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { EvidencePanelComponent } from '../../shared/components/evidence-panel/evidence-panel.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MarkdownViewerComponent } from '../../shared/components/markdown-viewer/markdown-viewer.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'zd-doc-page',
  standalone: true,
  imports: [
    RouterLink,
    IconComponent,
    StatusBadgeComponent,
    MarkdownViewerComponent,
    EvidencePanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-page.component.html',
  styleUrl: './doc-page.component.scss',
})
export class DocPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly docsData = inject(DocsDataService);

  readonly currentId = signal('');
  readonly page = signal<DocPagePayload | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') ?? '';
          this.currentId.set(id);
          this.loading.set(true);
          this.error.set(false);
          return this.docsData.getPage(id);
        }),
      )
      .subscribe({
        next: (doc) => {
          this.page.set(doc);
          this.loading.set(false);
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0 });
          }
        },
        error: () => {
          this.page.set(null);
          this.loading.set(false);
          this.error.set(true);
        },
      });
  }

  scrollToHeading(event: Event, headingId: string): void {
    event.preventDefault();
    const el = document.getElementById(headingId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  resolveRelatedTitle(id: string): string {
    const match = this.docsData.manifest()?.pages.find((p) => p.id === id);
    return match ? match.title : id;
  }
}
