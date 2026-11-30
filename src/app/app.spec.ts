import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should render the ZELLA Docs portal shell', () => {
    const fixture = TestBed.createComponent(App);
    const httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock.expectOne('docs/manifest.json').flush({
      metadata: {
        portalVersion: '1.0.0',
        sourceRepoName: 'ZELLA',
        sourceRemoteUrl: 'https://github.com/Zella-Sistemas/ZELLA',
        sourceBranch: 'stg',
        sourceCommit: '8bb9533a6dc21a3b8a33b162a485bfe6b9b999e2',
        analysisDate: '2026-11-30',
        generatedAt: '2026-11-30T00:00:00Z',
        pageCount: 11,
        diagramCount: 7,
        moduleCount: 10,
        adrCount: 16,
        endpointModuleCount: 14,
      },
      sections: [],
      pages: [],
    });
    httpMock.expectOne('docs/search-index.json').flush([]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('ZELLA');
    expect(el.textContent).toContain('Docs');
    expect(el.querySelector('aside.zd-sidebar')).toBeTruthy();
  });
});
