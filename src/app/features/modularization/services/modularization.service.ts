import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type {
  ModularizationCatalog,
  ModularizationConsumersCatalog,
} from '../models/modularization.model';

@Injectable({ providedIn: 'root' })
export class ModularizationService {
  private readonly http = inject(HttpClient);
  private catalog$?: Observable<ModularizationCatalog>;
  private consumers$?: Observable<ModularizationConsumersCatalog>;

  getCatalog(): Observable<ModularizationCatalog> {
    if (!this.catalog$) {
      this.catalog$ = this.http
        .get<ModularizationCatalog>('docs/modularization/settings-catalog.json')
        .pipe(shareReplay(1));
    }
    return this.catalog$;
  }

  getConsumers(): Observable<ModularizationConsumersCatalog> {
    if (!this.consumers$) {
      this.consumers$ = this.http
        .get<ModularizationConsumersCatalog>('docs/modularization/consumers.json')
        .pipe(shareReplay(1));
    }
    return this.consumers$;
  }
}
