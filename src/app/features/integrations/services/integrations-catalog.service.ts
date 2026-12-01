import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type {
  ExternalIntegrationsCatalog,
  MediatorCatalog,
  TransactionCatalog,
} from '../models/integrations-catalog.model';

@Injectable({ providedIn: 'root' })
export class IntegrationsCatalogService {
  private readonly http = inject(HttpClient);
  private catalog$?: Observable<ExternalIntegrationsCatalog>;
  private mediator$?: Observable<MediatorCatalog>;
  private transactions$?: Observable<TransactionCatalog>;

  getIntegrations(): Observable<ExternalIntegrationsCatalog> {
    if (!this.catalog$) {
      this.catalog$ = this.http
        .get<ExternalIntegrationsCatalog>('docs/integrations/integration-catalog.json')
        .pipe(shareReplay(1));
    }
    return this.catalog$;
  }

  getMediatorCatalog(): Observable<MediatorCatalog> {
    if (!this.mediator$) {
      this.mediator$ = this.http
        .get<MediatorCatalog>('docs/api/mediator-catalog.json')
        .pipe(shareReplay(1));
    }
    return this.mediator$;
  }

  getTransactionCatalog(): Observable<TransactionCatalog> {
    if (!this.transactions$) {
      this.transactions$ = this.http
        .get<TransactionCatalog>('docs/api/transaction-catalog.json')
        .pipe(shareReplay(1));
    }
    return this.transactions$;
  }
}
