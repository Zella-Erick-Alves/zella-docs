export interface WebEnvironmentKey {
  id: string;
  key: string;
  type: string;
  origin: string;
  delivery: string;
  sensitivity: 'sensitive' | 'public';
  required: string;
  responsibility: string;
  sampleValue: string;
  overriddenIn: string[];
  consumerCount: number;
  consumers: string[];
  status: string;
}

export interface WebBuildConfig {
  name: string;
  fileReplacements: Array<{ replace: string; with: string }>;
  optimization: boolean;
  sourceMap: boolean;
}

export interface WebEnvironmentsCatalog {
  generatedAt: string;
  sourceFiles: string[];
  buildConfigurations: WebBuildConfig[];
  keys: WebEnvironmentKey[];
  summary: {
    totalKeys: number;
    sensitiveKeysInBundle: string[];
    unusedCandidateKeys: string[];
    buildConfigCount: number;
  };
}

export interface ApiConfigKey {
  id: string;
  key: string;
  section: string;
  category: string;
  type: string;
  sensitivity: 'sensitive' | 'public';
  environments: string[];
  sampleValue: string;
}

export interface ApiOptionsClass {
  className: string;
  section: string | null;
  file: string;
  hasInlineValidation: boolean;
}

export interface ApiConfigurationsCatalog {
  generatedAt: string;
  sourceFiles: string[];
  precedenceOrder: string[];
  keys: ApiConfigKey[];
  optionsClasses: ApiOptionsClass[];
  summary: {
    totalKeys: number;
    sensitiveKeyCount: number;
    optionsClassCount: number;
    envDivergenceCount: number;
  };
}

export interface EnvironmentMatrixRow {
  environment: string;
  webConfig: string;
  apiConfig: string;
  database: string;
  authMode: string;
  observability: string;
  notes: string;
}

export interface EnvironmentMatrixCatalog {
  generatedAt: string;
  matrix: EnvironmentMatrixRow[];
}

export type ConfigCatalogTab = 'web' | 'api' | 'options' | 'matrix';
