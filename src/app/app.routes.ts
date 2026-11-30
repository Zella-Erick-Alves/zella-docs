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
    path: '**',
    redirectTo: '',
  },
];
