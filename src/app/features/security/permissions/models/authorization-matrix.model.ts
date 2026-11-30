export type MatrixComparisonStatus =
  | 'ALIGNED'
  | 'WEB_MORE_RESTRICTIVE'
  | 'API_MORE_RESTRICTIVE'
  | 'INTENTIONALLY_DIFFERENT'
  | 'API_AUTHORIZATION_NOT_FOUND'
  | 'WEB_AUTHORIZATION_NOT_FOUND'
  | 'DYNAMIC_AUTHORIZATION'
  | 'UNRESOLVED_MAPPING'
  | 'NEEDS_REVIEW';

export interface AuthorizationMatrixRow {
  id: string;
  module: string;
  claimName: string;
  screen: string;
  action: string;
  webPermission: string;
  webFile: string;
  httpMethod: string;
  endpoint: string;
  apiAuthorization: string;
  apiFile: string;
  cqrsRequest: string | null;
  status: MatrixComparisonStatus;
}
