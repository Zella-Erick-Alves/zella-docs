import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'docs/:id',
    loadComponent: () =>
      import('./features/documentation/doc-page.component').then((m) => m.DocPageComponent),
  },
  {
    path: 'explorar/modulos',
    loadComponent: () =>
      import('./features/modules/modules-explorer.component').then(
        (m) => m.ModulesExplorerComponent,
      ),
  },
  {
    path: 'explorar/endpoints',
    loadComponent: () =>
      import('./features/endpoints/endpoints-catalog.component').then(
        (m) => m.EndpointsCatalogComponent,
      ),
  },
  {
    path: 'engenharia/decisoes',
    loadComponent: () =>
      import('./features/decisions/decisions-catalog.component').then(
        (m) => m.DecisionsCatalogComponent,
      ),
  },
  {
    path: 'arquitetura/diagramas',
    loadComponent: () =>
      import('./features/diagrams/diagrams-gallery.component').then(
        (m) => m.DiagramsGalleryComponent,
      ),
  },
  {
    path: 'seguranca/claims',
    loadComponent: () =>
      import(
        './features/security/permissions/pages/permission-catalog/permission-catalog.component'
      ).then((m) => m.PermissionCatalogComponent),
  },
  {
    path: 'seguranca/matriz',
    loadComponent: () =>
      import(
        './features/security/permissions/pages/authorization-matrix/authorization-matrix.component'
      ).then((m) => m.AuthorizationMatrixComponent),
  },
  {
    path: 'seguranca/divergencias',
    loadComponent: () =>
      import(
        './features/security/permissions/pages/authorization-findings/authorization-findings.component'
      ).then((m) => m.AuthorizationFindingsComponent),
  },
  {
    path: 'configuracoes/catalogo',
    loadComponent: () =>
      import('./features/configuration/configuration-catalog.component').then(
        (m) => m.ConfigurationCatalogComponent,
      ),
  },
  {
    path: 'modulos/modularizacao',
    loadComponent: () =>
      import('./features/modularization/modularization-explorer.component').then(
        (m) => m.ModularizationExplorerComponent,
      ),
  },
  {
    path: 'modulos/central-escalation',
    loadComponent: () =>
      import('./features/escalation-center/escalation-center.component').then(
        (m) => m.EscalationCenterComponent,
      ),
  },
  {
    path: 'integracoes/catalogo',
    loadComponent: () =>
      import('./features/integrations/integrations-catalog.component').then(
        (m) => m.IntegrationsCatalogComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
