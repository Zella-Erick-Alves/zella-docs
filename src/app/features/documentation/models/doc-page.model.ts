import type { SourceReference } from '../../../core/models/source-reference.model';
import type { DocAudience, DocStatus } from '../../../core/types/doc-status.types';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface DocPageLink {
  id: string;
  title: string;
  route: string;
}

export interface DocPagePayload {
  id: string;
  title: string;
  section: string;
  sectionLabel: string;
  order: number;
  summary: string;
  tags: string[];
  status: DocStatus;
  audience: DocAudience;
  markdown: string;
  toc: TocItem[];
  sources: SourceReference[];
  related: string[];
  prev: DocPageLink | null;
  next: DocPageLink | null;
}
