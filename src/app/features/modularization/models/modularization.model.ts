export interface ModularizationItem {
  id: string;
  name: string;
  menuCode: string;
  webRoute: string;
  webFeaturePath: string;
  apiEndpointPath: string;
  apiBaseRoute: string;
  scope: string;
  claim: string;
  description: string;
  impactAreas: string[];
  escalationRelation: string;
  verifiedInMenu: boolean;
  verifiedWeb: boolean;
  verifiedApi: boolean;
  apiRoutes: string[];
  webTests: string[];
  status: string;
}

export interface ModularizationCatalog {
  generatedAt: string;
  menuSource: string;
  menuLabel: string;
  items: ModularizationItem[];
  summary: {
    totalSubmenus: number;
    verifiedCount: number;
    totalApiRoutes: number;
    apiConsumerCount: number;
  };
}

export interface ModularizationConsumer {
  file: string;
  layer: string;
  mechanism: string;
}

export interface ModularizationConsumersCatalog {
  generatedAt: string;
  consumers: ModularizationConsumer[];
}
