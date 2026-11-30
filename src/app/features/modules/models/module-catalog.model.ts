import type { DocStatus } from '../../../core/types/doc-status.types';

export interface ModuleWebFeatureInfo {
  path: string;
  route: string;
  subfeatures: string[];
  componentsCount: number;
  servicesCount: number;
  specsCount: number;
  guards: string[];
}

export interface ModuleApiEndpointsInfo {
  modulePath: string;
  fileCount: number;
  sampleRoutes: string[];
  auth: string;
}

export interface ModuleApplicationCqrsInfo {
  modulePath: string;
  commands: number;
  queries: number;
  handlers: number;
  validators: number;
}

export interface ModuleDomainLayerInfo {
  modelsFolder: string;
  fileCount: number;
}

export interface ModuleDataLayerInfo {
  notes: string;
  outboxOrWorkers: string[];
}

export interface ModuleCatalogItem {
  id: string;
  name: string;
  domainArea: string;
  description: string;
  status: DocStatus;
  webFeature: ModuleWebFeatureInfo | null;
  apiEndpoints: ModuleApiEndpointsInfo | null;
  applicationCqrs: ModuleApplicationCqrsInfo | null;
  domainLayer: ModuleDomainLayerInfo | null;
  dataLayer: ModuleDataLayerInfo;
  dependencies: string[];
  relatedDocs: string[];
  pendingRelations: string[];
}
