import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DocsDataService } from '../../../../../core/services/docs-data.service';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../../../../shared/components/status-badge/status-badge.component';
import type { PermissionCatalogEntry, PermissionType } from '../../models/permission.model';
import { PermissionCatalogService } from '../../services/permission-catalog.service';

@Component({
  selector: 'zd-permission-catalog',
  standalone: true,
  imports: [RouterLink, IconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './permission-catalog.component.html',
  styleUrl: './permission-catalog.component.scss',
})
export class PermissionCatalogComponent implements OnInit {
  private readonly catalogService = inject(PermissionCatalogService);
  private readonly docsData = inject(DocsDataService);

  readonly entries = signal<PermissionCatalogEntry[]>([]);
  readonly query = signal('');
  readonly typeFilter = signal<PermissionType | 'all'>('all');
  readonly actionFilter = signal('all');
  readonly selectedId = signal('');

  readonly filtered = computed(() => {
    const terms = this.normalize(this.query()).split(/\s+/).filter(Boolean);
    const type = this.typeFilter();
    return this.entries().filter((item) => {
      if (type !== 'all' && item.type !== type) return false;
      if (terms.length === 0) return true;
      const searchable = this.normalize(
        [item.name, item.module, ...item.acceptedValues].join(' '),
      );
      return terms.every((term) => searchable.includes(term));
    });
  });

  readonly selected = computed(() => {
    const list = this.filtered();
    if (list.length === 0) return null;
    return list.find((c) => c.id === this.selectedId()) ?? list[0];
  });

  readonly effectiveAction = computed(() => {
    const selected = this.selected();
    if (!selected) return 'all';

    const action = this.actionFilter();
    if (action !== 'all') return action;

    const query = this.normalize(this.query());
    return (
      selected.acceptedValues.find((value) => query.includes(this.normalize(value))) ?? 'all'
    );
  });

  readonly visibleWebUsages = computed(() => {
    const selected = this.selected();
    const action = this.effectiveAction();
    if (!selected) return [];
    return action === 'all'
      ? selected.webUsages
      : selected.webUsages.filter((usage) => this.normalize(usage.action) === this.normalize(action));
  });

  readonly visibleApiUsages = computed(() => {
    const selected = this.selected();
    const action = this.effectiveAction();
    if (!selected) return [];
    return action === 'all'
      ? selected.apiUsages
      : selected.apiUsages.filter((usage) => this.normalize(usage.action) === this.normalize(action));
  });

  ngOnInit(): void {
    this.catalogService.getClaimsCatalog().subscribe({
      next: (data) => {
        this.entries.set(data);
        if (data.length > 0) {
          this.selectedId.set(data[0].id);
        }
      },
    });
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.actionFilter.set('all');
  }

  onAction(event: Event): void {
    this.actionFilter.set((event.target as HTMLSelectElement).value);
  }

  selectClaim(id: string): void {
    this.selectedId.set(id);
    this.actionFilter.set('all');
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase();
  }

  commitUrl(path: string): string | null {
    return this.docsData.getSourceCommitUrl(path);
  }
}
