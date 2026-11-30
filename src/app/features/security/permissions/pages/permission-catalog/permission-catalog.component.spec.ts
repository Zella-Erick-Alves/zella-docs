import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermissionCatalogComponent } from './permission-catalog.component';

describe('PermissionCatalogComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionCatalogComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('loads and filters claims catalog entries', () => {
    const fixture = TestBed.createComponent(PermissionCatalogComponent);
    const httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock.expectOne('docs/security/claims-catalog.json').flush([
      {
        id: 'ordempesagem',
        name: 'OrdemPesagem',
        type: 'claim',
        module: 'Balanca',
        origin: 'WEB / API',
        acceptedValues: ['Consultar', 'Adicionar'],
        webUsageCount: 5,
        apiUsageCount: 12,
        status: 'verified',
        webUsages: [],
        apiUsages: [],
      },
      {
        id: 'autoatendimentoagendamento',
        name: 'AutoatendimentoAgendamento',
        type: 'policy',
        module: 'IA',
        origin: 'Authentication.cs',
        acceptedValues: ['appointment:create:self'],
        webUsageCount: 0,
        apiUsageCount: 1,
        status: 'partial',
        webUsages: [],
        apiUsages: [],
      },
    ]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('OrdemPesagem');
    expect(text).toContain('AutoatendimentoAgendamento');

    fixture.componentInstance.typeFilter.set('policy');
    expect(fixture.componentInstance.filtered().length).toBe(1);
    expect(fixture.componentInstance.filtered()[0].name).toBe('AutoatendimentoAgendamento');
  });
});
