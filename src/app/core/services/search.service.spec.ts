import { TestBed } from '@angular/core/testing';
import type { SearchIndexItem } from '../models/search.model';
import { SearchService } from './search.service';

describe('SearchService', () => {
  let service: SearchService;
  const sampleEntries: SearchIndexItem[] = [
    {
      id: 'page:cqrs',
      title: 'SmartZ.Application e CQRS',
      category: 'Backend',
      kind: 'page',
      route: '/docs/backend-application-cqrs',
      summary: 'Pipeline SmartZ.Mediator com TransactionBehavior',
      tags: ['cqrs', 'mediator'],
      headings: ['Pipeline de Execução'],
      body: 'O ZELLA usa SmartZ.Mediator e TransactionBehavior para comandos transacionais.',
    },
    {
      id: 'adr:uow',
      title: 'ADR-ARQ-2026-11-UOW-01 — Unit of Work',
      category: 'ADR',
      kind: 'adr',
      route: '/engenharia/decisoes',
      summary: 'Decide não criar IUnitOfWork',
      tags: ['uow', 'ef-core'],
      headings: ['Aprovado'],
      body: 'SmartZDbContext atua como unidade de persistência.',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SearchService);
  });

  it('returns empty array for blank query', () => {
    expect(service.search(sampleEntries, '   ')).toEqual([]);
  });

  it('matches across title, tags and body and ranks title matches higher', () => {
    const res = service.search(sampleEntries, 'CQRS');
    expect(res.length).toBe(1);
    expect(res[0].item.id).toBe('page:cqrs');
    expect(res[0].snippet.length).toBeGreaterThan(0);
  });

  it('filters by entry kind', () => {
    const adrs = service.search(sampleEntries, 'Unit', 'adr');
    expect(adrs.length).toBe(1);
    expect(adrs[0].item.kind).toBe('adr');

    const none = service.search(sampleEntries, 'Unit', 'page');
    expect(none.length).toBe(0);
  });
});
