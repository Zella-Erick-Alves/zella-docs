export interface EndpointModuleCatalogItem {
  module: string;
  version: 'v1' | 'v1/v2';
  fileCount: number;
  baseRoutes: string[];
  authPolicy: string;
  notes: string;
  sourcePath: string;
  relatedDocId: string;
}
