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
import type {
  AuthorizationFinding,
  FindingSeverity,
} from '../../models/authorization-finding.model';
import { PermissionCatalogService } from '../../services/permission-catalog.service';

@Component({
  selector: 'zd-authorization-findings',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './authorization-findings.component.html',
  styleUrl: './authorization-findings.component.scss',
})
export class AuthorizationFindingsComponent implements OnInit {
  private readonly catalogService = inject(PermissionCatalogService);
  private readonly docsData = inject(DocsDataService);

  readonly findings = signal<AuthorizationFinding[]>([]);
  readonly severity = signal<FindingSeverity | 'all'>('all');

  readonly filtered = computed(() => {
    const s = this.severity();
    if (s === 'all') return this.findings();
    return this.findings().filter((f) => f.severity === s);
  });

  ngOnInit(): void {
    this.catalogService.getAuthorizationFindings().subscribe({
      next: (data) => this.findings.set(data),
    });
  }

  commitUrl(path: string): string | null {
    if (!path || path.startsWith('docs/generated/')) return null;
    return this.docsData.getSourceCommitUrl(path);
  }
}
