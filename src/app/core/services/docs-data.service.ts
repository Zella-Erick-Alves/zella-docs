import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of, shareReplay, tap } from 'rxjs';
import type { AdrCatalogItem } from '../../features/decisions/models/adr-catalog.model';
import type { DiagramCatalogItem } from '../../features/diagrams/models/diagram-catalog.model';
import type { DocPagePayload } from '../../features/documentation/models/doc-page.model';
import type { EndpointModuleCatalogItem } from '../../features/endpoints/models/endpoint-catalog.model';
import type { ModuleCatalogItem } from '../../features/modules/models/module-catalog.model';
import type { DocsManifest } from '../models/portal-manifest.model';
import type { SearchIndexItem } from '../models/search.model';

@Injectable({ providedIn: 'root' })
export class DocsDataService {
  private readonly http = inject(HttpClient);
  private readonly pageCache = new Map<string, Observable<DocPagePayload>>();

  readonly manifest = signal<DocsManifest | null>(null);
  private manifest$?: Observable<DocsManifest>;
  private searchIndex$?: Observable<SearchIndexItem[]>;
  private modules$?: Observable<ModuleCatalogItem[]>;
  private adrs$?: Observable<AdrCatalogItem[]>;
  private endpoints$?: Observable<EndpointModuleCatalogItem[]>;
  private diagrams$?: Observable<DiagramCatalogItem[]>;

  getManifest(): Observable<DocsManifest> {
    if (!this.manifest$) {
      this.manifest$ = this.http.get<DocsManifest>('docs/manifest.json').pipe(
        tap((data) => this.manifest.set(data)),
        shareReplay(1),
      );
    }
    return this.manifest$;
  }

  getPage(id: string): Observable<DocPagePayload> {
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
    const cached = this.pageCache.get(safeId);
    if (cached) {
      return cached;
    }

    const req$ = this.http
      .get<DocPagePayload>(`docs/pages/${safeId}.json`)
      .pipe(shareReplay(1));
    this.pageCache.set(safeId, req$);
    return req$;
  }

  getSearchIndex(): Observable<SearchIndexItem[]> {
    if (!this.searchIndex$) {
      this.searchIndex$ = this.http
        .get<SearchIndexItem[]>('docs/search-index.json')
        .pipe(shareReplay(1));
    }
    return this.searchIndex$;
  }

  getModulesCatalog(): Observable<ModuleCatalogItem[]> {
    if (!this.modules$) {
      this.modules$ = this.http
        .get<ModuleCatalogItem[]>('docs/catalogs/modules.json')
        .pipe(shareReplay(1));
    }
    return this.modules$;
  }

  getAdrsCatalog(): Observable<AdrCatalogItem[]> {
    if (!this.adrs$) {
      this.adrs$ = this.http
        .get<AdrCatalogItem[]>('docs/catalogs/adrs.json')
        .pipe(shareReplay(1));
    }
    return this.adrs$;
  }

  getEndpointsCatalog(): Observable<EndpointModuleCatalogItem[]> {
    if (!this.endpoints$) {
      this.endpoints$ = this.http
        .get<EndpointModuleCatalogItem[]>('docs/catalogs/endpoints.json')
        .pipe(shareReplay(1));
    }
    return this.endpoints$;
  }

  getDiagramsCatalog(): Observable<DiagramCatalogItem[]> {
    if (!this.diagrams$) {
      this.diagrams$ = this.http
        .get<DiagramCatalogItem[]>('docs/catalogs/diagrams.json')
        .pipe(shareReplay(1));
    }
    return this.diagrams$;
  }

  getSourceCommitUrl(relativePath: string): string | null {
    const meta = this.manifest()?.metadata;
    if (!meta?.sourceRemoteUrl || !meta.sourceCommit) {
      return null;
    }
    const cleanRemote = meta.sourceRemoteUrl.replace(/\.git$/, '').replace(/\/$/, '');
    if (!cleanRemote.startsWith('https://github.com/')) {
      return null;
    }
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    return `${cleanRemote}/blob/${meta.sourceCommit}/${normalized}`;
  }

  clearPageCache(): Observable<void> {
    this.pageCache.clear();
    return of(undefined);
  }
}
