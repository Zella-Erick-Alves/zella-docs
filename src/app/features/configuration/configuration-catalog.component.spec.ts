import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ConfigurationCatalogComponent } from './configuration-catalog.component';
import { ConfigurationCatalogService } from './services/configuration-catalog.service';

describe('ConfigurationCatalogComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfigurationCatalogComponent],
      providers: [
        provideRouter([]),
        {
          provide: ConfigurationCatalogService,
          useValue: {
            getWebEnvironments: () =>
              of({
                generatedAt: '2026-12-01T00:00:00Z',
                sourceFiles: [],
                buildConfigurations: [],
                keys: [
                  {
                    id: 'web:urlAPI',
                    key: 'urlAPI',
                    type: 'string',
                    origin: 'environment.common.ts',
                    delivery: 'build-time',
                    sensitivity: 'public',
                    required: 'sim',
                    responsibility: 'URL base da API',
                    sampleValue: 'https://api.example.local',
                    overriddenIn: ['environment.prod.ts'],
                    consumerCount: 5,
                    consumers: [],
                    status: 'verified',
                  },
                ],
                summary: {
                  totalKeys: 1,
                  sensitiveKeysInBundle: [],
                  unusedCandidateKeys: [],
                  buildConfigCount: 1,
                },
              }),
            getApiConfigurations: () =>
              of({
                generatedAt: '2026-12-01T00:00:00Z',
                sourceFiles: [],
                precedenceOrder: [],
                keys: [],
                optionsClasses: [],
                summary: {
                  totalKeys: 0,
                  sensitiveKeyCount: 0,
                  optionsClassCount: 0,
                  envDivergenceCount: 0,
                },
              }),
            getMatrix: () => of({ generatedAt: '2026-12-01T00:00:00Z', matrix: [] }),
          },
        },
      ],
    }).compileComponents();
  });

  it('should render sanitized WEB environment keys', () => {
    const fixture = TestBed.createComponent(ConfigurationCatalogComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('urlAPI');
    expect(text).toContain('URL base da API');
  });
});
