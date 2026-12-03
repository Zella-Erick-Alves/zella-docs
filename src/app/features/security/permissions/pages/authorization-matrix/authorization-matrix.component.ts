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
import type {
  AuthorizationMatrixRow,
  MatrixComparisonStatus,
} from '../../models/authorization-matrix.model';
import { PermissionCatalogService } from '../../services/permission-catalog.service';

function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\/?dashboard\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

@Component({
  selector: 'zd-authorization-matrix',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './authorization-matrix.component.html',
  styleUrl: './authorization-matrix.component.scss',
})
export class AuthorizationMatrixComponent implements OnInit {
  private readonly catalogService = inject(PermissionCatalogService);
  private readonly docsData = inject(DocsDataService);

  readonly rows = signal<AuthorizationMatrixRow[]>([]);
  readonly query = signal('');
  readonly statusFilter = signal<MatrixComparisonStatus | 'all'>('all');
  readonly expandedId = signal<string | null>(null);

  readonly filtered = computed(() => {
    const q = normalizeSearchText(this.query());
    const st = this.statusFilter();
    return this.rows().filter((r) => {
      if (st !== 'all' && r.status !== st) return false;
      if (!q) return true;
      return [
        r.module,
        r.claimName,
        r.screen,
        r.action,
        r.webPermission,
        r.endpoint,
        r.apiAuthorization,
        r.cqrsRequest ?? '',
      ].some((value) => normalizeSearchText(value).includes(q));
    });
  });

  ngOnInit(): void {
    this.catalogService.getAuthorizationMatrix().subscribe({
      next: (data) => this.rows.set(data),
    });
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  toggleRow(id: string): void {
    this.expandedId.update((curr) => (curr === id ? null : id));
  }

  commitUrl(path: string): string | null {
    return path ? this.docsData.getSourceCommitUrl(path) : null;
  }
}
