import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type {
  EscalationComponentsCatalog,
  EscalationFlowsCatalog,
  EscalationPermissionsCatalog,
} from '../models/escalation-center.model';

@Injectable({ providedIn: 'root' })
export class EscalationCenterService {
  private readonly http = inject(HttpClient);
  private components$?: Observable<EscalationComponentsCatalog>;
  private flows$?: Observable<EscalationFlowsCatalog>;
  private permissions$?: Observable<EscalationPermissionsCatalog>;

  getComponents(): Observable<EscalationComponentsCatalog> {
    if (!this.components$) {
      this.components$ = this.http
        .get<EscalationComponentsCatalog>('docs/escalation-center/components.json')
        .pipe(shareReplay(1));
    }
    return this.components$;
  }

  getFlows(): Observable<EscalationFlowsCatalog> {
    if (!this.flows$) {
      this.flows$ = this.http
        .get<EscalationFlowsCatalog>('docs/escalation-center/flows.json')
        .pipe(shareReplay(1));
    }
    return this.flows$;
  }

  getPermissions(): Observable<EscalationPermissionsCatalog> {
    if (!this.permissions$) {
      this.permissions$ = this.http
        .get<EscalationPermissionsCatalog>('docs/escalation-center/permissions.json')
        .pipe(shareReplay(1));
    }
    return this.permissions$;
  }
}
