export type PermissionType = 'claim' | 'role' | 'policy' | 'contextual-rule';

export interface PermissionWebUsage {
  kind: string;
  feature: string;
  target: string;
  action: string;
  behavior: string;
  file: string;
  line: number;
}

export interface PermissionApiUsage {
  method: string;
  route: string;
  module: string;
  action: string;
  mode: string;
  operator: string;
  cqrsRequest: string | null;
  file: string;
  line: number;
}

export interface PermissionCatalogEntry {
  id: string;
  name: string;
  type: PermissionType;
  module: string;
  origin: string;
  acceptedValues: string[];
  webUsageCount: number;
  apiUsageCount: number;
  status: string;
  webUsages: PermissionWebUsage[];
  apiUsages: PermissionApiUsage[];
}
