export interface VerifiedClientRef {
  path: string;
  exists: boolean;
}

export interface ExternalIntegrationEntry {
  id: string;
  name: string;
  externalSystem: string;
  category: string;
  direction: string;
  ownerModule: string;
  state: string;
  clients: string[];
  verifiedClients: VerifiedClientRef[];
  workers: string[];
  endpoints: string[];
  configKeys: string[];
  authMechanism: string;
  resilience: string;
  observability: string;
  modularizationLink: string;
  coverageStatus: string;
}

export interface ExternalIntegrationsCatalog {
  generatedAt: string;
  summary: {
    totalIntegrations: number;
    activeInCode: number;
    conditionallyEnabled: number;
    implementedNotConfirmed: number;
    mapped: number;
  };
  integrations: ExternalIntegrationEntry[];
}

export interface MediatorBehaviorEntry {
  order: number;
  name: string;
  path: string;
  responsibility: string;
  shortCircuits: boolean;
}

export interface MediatorCatalog {
  generatedAt: string;
  libraryType: string;
  diRegistration: string;
  pipelineBehaviors: MediatorBehaviorEntry[];
  summary: {
    commands: number;
    queries: number;
    handlers: number;
    validators: number;
    transactionalCommands: number;
    serializableCommands: number;
    behaviorCount: number;
  };
}

export interface TransactionOutboxFlow {
  name: string;
  entity: string;
  worker: string;
  scope: string;
}

export interface TransactionCatalog {
  generatedAt: string;
  adrReference: {
    id: string;
    path: string;
    verified: boolean;
    decisionSummary: string;
  };
  outboxFlows: TransactionOutboxFlow[];
}

export type IntegrationsCatalogTab = 'integrations' | 'backend-pipeline';
