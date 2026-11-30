export type SearchEntryKind = 'page' | 'module' | 'adr' | 'endpoint' | 'spec';

export interface SearchIndexItem {
  id: string;
  title: string;
  category: string;
  kind: SearchEntryKind;
  route: string;
  summary: string;
  tags: string[];
  headings: string[];
  body: string;
  status?: string;
}

export interface SearchResultItem {
  item: SearchIndexItem;
  score: number;
  snippet: string;
}

export interface SearchFilterTab {
  label: string;
  value: SearchEntryKind | 'all';
}
