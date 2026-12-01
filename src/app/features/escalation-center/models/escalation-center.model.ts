export interface EscalationComponentEntry {
  id: string;
  layer: string;
  name: string;
  path: string;
  route: string;
  responsibility: string;
  exists: boolean;
  status: string;
}

export interface EscalationComponentsCatalog {
  generatedAt: string;
  components: EscalationComponentEntry[];
}

export interface EscalationStateEntry {
  value: number;
  name: string;
  description: string;
}

export interface EscalationTransitionEntry {
  from: string;
  to: string;
  trigger: string;
  actor: string;
  event: string;
}

export interface EscalationFlowsCatalog {
  generatedAt: string;
  states: EscalationStateEntry[];
  transitions: EscalationTransitionEntry[];
  integrationEvents: string[];
  invariants: string[];
}

export interface EscalationPermissionEntry {
  scope: string;
  claim: string;
  action: string;
  source: string;
}

export interface EscalationPermissionsCatalog {
  generatedAt: string;
  permissions: EscalationPermissionEntry[];
}
