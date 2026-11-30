import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import type { AdrCatalogItem } from './models/adr-catalog.model';
import { DocsDataService } from '../../core/services/docs-data.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DateBrPipe } from '../../shared/pipes/date-br.pipe';

@Component({
  selector: 'zd-decisions-catalog',
  standalone: true,
  imports: [IconComponent, StatusBadgeComponent, DateBrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './decisions-catalog.component.html',
  styleUrl: './decisions-catalog.component.scss',
})
export class DecisionsCatalogComponent implements OnInit {
  private readonly docsData = inject(DocsDataService);

  readonly items = signal<AdrCatalogItem[]>([]);
  readonly statusFilter = signal<string>('all');

  readonly filterOptions = [
    { label: 'Todos (16)', value: 'all' },
    { label: 'Aprovados', value: 'approved' },
    { label: 'Parciais', value: 'partially-implemented' },
    { label: 'Substituídos', value: 'superseded' },
    { label: 'Propostos (não aprovados)', value: 'proposed' },
    { label: 'Status divergente', value: 'mixed' },
  ];

  readonly filtered = computed(() => {
    const f = this.statusFilter();
    if (f === 'all') {
      return this.items();
    }
    return this.items().filter((a) => a.status === f);
  });

  ngOnInit(): void {
    this.docsData.getAdrsCatalog().subscribe({
      next: (data) => this.items.set(data),
    });
  }

  commitUrl(path: string): string | null {
    return this.docsData.getSourceCommitUrl(path);
  }
}
