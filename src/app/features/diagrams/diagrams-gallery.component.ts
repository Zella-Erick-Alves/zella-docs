import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DiagramCatalogItem } from './models/diagram-catalog.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { MermaidDiagramComponent } from '../../shared/components/mermaid-diagram/mermaid-diagram.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'zd-diagrams-gallery',
  standalone: true,
  imports: [RouterLink, MermaidDiagramComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diagrams-gallery.component.html',
  styleUrl: './diagrams-gallery.component.scss',
})
export class DiagramsGalleryComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);

  readonly diagrams = signal<DiagramCatalogItem[]>([]);
  readonly category = signal('all');

  readonly categories = computed(() =>
    Array.from(new Set(this.diagrams().map((d) => d.category))),
  );

  readonly filtered = computed(() => {
    const c = this.category();
    if (c === 'all') {
      return this.diagrams();
    }
    return this.diagrams().filter((d) => d.category === c);
  });

  ngOnInit(): void {
    this.docsData.getDiagramsCatalog().subscribe({
      next: (data) => this.diagrams.set(data),
    });
  }
}
