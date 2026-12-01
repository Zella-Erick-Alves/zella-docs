import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type {
  ApiConfigurationsCatalog,
  EnvironmentMatrixCatalog,
  WebEnvironmentsCatalog,
} from '../models/configuration-catalog.model';

@Injectable({ providedIn: 'root' })
export class ConfigurationCatalogService {
  private readonly http = inject(HttpClient);
  private web$?: Observable<WebEnvironmentsCatalog>;
  private api$?: Observable<ApiConfigurationsCatalog>;
  private matrix$?: Observable<EnvironmentMatrixCatalog>;

  getWebEnvironments(): Observable<WebEnvironmentsCatalog> {
    if (!this.web$) {
      this.web$ = this.http
        .get<WebEnvironmentsCatalog>('docs/configuration/web-environments.json')
        .pipe(shareReplay(1));
    }
    return this.web$;
  }

  getApiConfigurations(): Observable<ApiConfigurationsCatalog> {
    if (!this.api$) {
      this.api$ = this.http
        .get<ApiConfigurationsCatalog>('docs/configuration/api-configurations.json')
        .pipe(shareReplay(1));
    }
    return this.api$;
  }

  getMatrix(): Observable<EnvironmentMatrixCatalog> {
    if (!this.matrix$) {
      this.matrix$ = this.http
        .get<EnvironmentMatrixCatalog>('docs/configuration/configuration-matrix.json')
        .pipe(shareReplay(1));
    }
    return this.matrix$;
  }
}
