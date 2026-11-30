export type AdrStatus =
  | 'approved'
  | 'partially-implemented'
  | 'superseded'
  | 'proposed'
  | 'mixed';

export interface AdrCatalogItem {
  id: string;
  title: string;
  kind: 'adr' | 'proposal';
  status: AdrStatus;
  statusLabel: string;
  date: string;
  summary: string;
  impactedAreas: string[];
  sourcePath: string;
  divergenceNote?: string;
}
