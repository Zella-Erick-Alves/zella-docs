import type { SourceReference } from '../../../core/models/source-reference.model';
import type { DocStatus } from '../../../core/types/doc-status.types';

export interface DiagramCatalogItem {
  id: string;
  title: string;
  category: string;
  description: string;
  accessibleSummary: string;
  status: DocStatus;
  mermaid: string;
  sources: SourceReference[];
  docId: string;
}
