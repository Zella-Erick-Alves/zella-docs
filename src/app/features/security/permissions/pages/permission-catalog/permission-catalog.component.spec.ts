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

  it('searches claim and action together and filters WEB and API usages', () => {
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
        webUsages: [
          {
            kind: 'route',
            feature: 'balanca',
            target: '/ordem/nova',
            action: 'Adicionar',
            behavior: 'BLOCKED_NAVIGATION',
            file: 'WEB/ordem.routes.ts',
            line: 10,
          },
          {
            kind: 'route',
            feature: 'balanca',
            target: '/ordem',
            action: 'Consultar',
            behavior: 'BLOCKED_NAVIGATION',
            file: 'WEB/ordem.routes.ts',
            line: 20,
          },
        ],
        apiUsages: [
          {
            method: 'POST',
            route: '/ordem',
            module: 'Balanca',
            action: 'Adicionar',
            mode: 'EXACT',
            operator: 'SINGLE',
            cqrsRequest: null,
            file: 'API/OrdemEndpoints.cs',
            line: 30,
          },
          {
            method: 'GET',
            route: '/ordem',
            module: 'Balanca',
            action: 'Consultar',
            mode: 'EXACT',
            operator: 'SINGLE',
            cqrsRequest: null,
            file: 'API/OrdemEndpoints.cs',
            line: 40,
          },
        ],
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

    fixture.componentInstance.query.set('OrdemPesagem Adicionar');
    expect(fixture.componentInstance.filtered().map((entry) => entry.name)).toEqual([
      'OrdemPesagem',
    ]);
    expect(fixture.componentInstance.effectiveAction()).toBe('Adicionar');
    expect(fixture.componentInstance.visibleWebUsages().map((usage) => usage.action)).toEqual([
      'Adicionar',
    ]);
    expect(fixture.componentInstance.visibleApiUsages().map((usage) => usage.action)).toEqual([
      'Adicionar',
    ]);

    fixture.componentInstance.query.set('');
    fixture.componentInstance.typeFilter.set('policy');
    expect(fixture.componentInstance.filtered().length).toBe(1);
    expect(fixture.componentInstance.filtered()[0].name).toBe('AutoatendimentoAgendamento');
  });
});
