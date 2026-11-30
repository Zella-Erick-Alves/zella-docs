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
  readonly selectedId = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const type = this.typeFilter();
    return this.entries().filter((item) => {
      if (type !== 'all' && item.type !== type) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q) ||
        item.acceptedValues.join(' ').toLowerCase().includes(q)
      );
    });
  });

  readonly selected = computed(() => {
    const list = this.filtered();
    if (list.length === 0) return null;
    return list.find((c) => c.id === this.selectedId()) ?? list[0];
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
  }

  commitUrl(path: string): string | null {
    return this.docsData.getSourceCommitUrl(path);
  }
}
