import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type { AuthorizationFinding } from '../models/authorization-finding.model';
import type { AuthorizationMatrixRow } from '../models/authorization-matrix.model';
import type { PermissionCatalogEntry } from '../models/permission.model';

@Injectable({ providedIn: 'root' })
export class PermissionCatalogService {
  private readonly http = inject(HttpClient);
  private claims$?: Observable<PermissionCatalogEntry[]>;
  private matrix$?: Observable<AuthorizationMatrixRow[]>;
  private findings$?: Observable<AuthorizationFinding[]>;

  getClaimsCatalog(): Observable<PermissionCatalogEntry[]> {
    if (!this.claims$) {
      this.claims$ = this.http
        .get<PermissionCatalogEntry[]>('docs/security/claims-catalog.json')
        .pipe(shareReplay(1));
    }
    return this.claims$;
  }

  getAuthorizationMatrix(): Observable<AuthorizationMatrixRow[]> {
    if (!this.matrix$) {
      this.matrix$ = this.http
        .get<AuthorizationMatrixRow[]>('docs/security/authorization-matrix.json')
        .pipe(shareReplay(1));
    }
    return this.matrix$;
  }

  getAuthorizationFindings(): Observable<AuthorizationFinding[]> {
    if (!this.findings$) {
      this.findings$ = this.http
        .get<AuthorizationFinding[]>('docs/security/authorization-findings.json')
        .pipe(shareReplay(1));
    }
    return this.findings$;
  }
}
