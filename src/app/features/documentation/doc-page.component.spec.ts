import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { DocPageComponent } from './doc-page.component';

describe('DocPageComponent', () => {
  const paramMap$ = new BehaviorSubject(convertToParamMap({ id: 'arquitetura-visao-geral' }));

  beforeEach(async () => {
    paramMap$.next(convertToParamMap({ id: 'arquitetura-visao-geral' }));
    await TestBed.configureTestingModule({
      imports: [DocPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
      ],
    }).compileComponents();
  });

  it('renders loaded markdown document with breadcrumbs, TOC and evidence', () => {
    const fixture = TestBed.createComponent(DocPageComponent);
    const httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock.expectOne('docs/pages/arquitetura-visao-geral.json').flush({
      id: 'arquitetura-visao-geral',
      title: 'Visão Geral da Arquitetura',
      section: 'arquitetura',
      sectionLabel: 'Arquitetura',
      order: 1,
      summary: 'Resumo de teste',
      tags: ['arquitetura'],
      status: 'verified',
      audience: 'internal',
      markdown: '## Seção Um\n\nConteúdo verificado.',
      toc: [{ id: 'secao-um', text: 'Seção Um', level: 2 }],
      sources: [{ path: 'API/SmartZ.API/Program.cs', symbol: 'Program' }],
      related: [],
      prev: null,
      next: null,
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Visão Geral da Arquitetura');
    expect(text).toContain('Seção Um');
    expect(text).toContain('API/SmartZ.API/Program.cs');
  });

  it('shows not-found error state when page JSON is missing', () => {
    paramMap$.next(convertToParamMap({ id: 'pagina-inexistente' }));
    const fixture = TestBed.createComponent(DocPageComponent);
    const httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock
      .expectOne('docs/pages/pagina-inexistente.json')
      .flush('Not Found', { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Documento não encontrado');
  });
});
