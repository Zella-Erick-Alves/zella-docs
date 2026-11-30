import type { DocAudience, DocStatus } from '../types/doc-status.types';

export interface DocNavItem {
  id: string;
  title: string;
  section: string;
  sectionLabel: string;
  order: number;
  summary: string;
  tags: string[];
  status: DocStatus;
  audience: DocAudience;
  route: string;
}

export interface DocSectionGroup {
  key: string;
  label: string;
  order: number;
  icon: string;
  items: DocNavItem[];
}

export interface PortalMetadata {
  portalVersion: string;
  sourceRepoName: string;
  sourceRemoteUrl: string;
  sourceBranch: string;
  sourceCommit: string;
  analysisDate: string;
  generatedAt: string;
  pageCount: number;
  diagramCount: number;
  moduleCount: number;
  adrCount: number;
  endpointModuleCount: number;
}

export interface DocsManifest {
  metadata: PortalMetadata;
  sections: DocSectionGroup[];
  pages: DocNavItem[];
}
