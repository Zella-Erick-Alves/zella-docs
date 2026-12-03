import assert from 'node:assert/strict';
import test from 'node:test';
import { buildUnmappedScreenRows } from './build-authorization-catalog.mjs';
import { parseApiEndpointFile } from './scan-api-authorization.mjs';
import { parseRoutesFromSource, scanUiUsagesInFile } from './scan-web-authorization.mjs';
import { validateAuthorizationMapping } from './validate-authorization-mapping.mjs';

test('parseRoutesFromSource extracts direct and inherited parent route claims', () => {
  const sample = `
    import { Routes } from '@angular/router';
    export const routes: Routes = [
      {
        path: 'usuarios',
        canActivate: [DefaultGuard],
        data: { claims: [{ nome: 'UsuarioClaims', valor: 'SmartzAdm' }] },
        children: [
          { path: 'editar/:id', canActivate: [DefaultGuard] }
        ]
      }
    ];
  `;
  const parsed = parseRoutesFromSource('WEB/src/app/features/configuracao/usuarios.routes.ts', sample);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].directClaims[0].nome, 'UsuarioClaims');
  assert.equal(parsed[1].inheritedClaims[0].nome, 'UsuarioClaims');
  assert.equal(parsed[1].effectiveClaims[0].valor, 'SmartzAdm');
});

test('buildUnmappedScreenRows indexes menu screens without explicit route claims', () => {
  const webData = {
    routes: [
      {
        feature: 'gestao',
        path: '/planejamento/calendario-agendamentos',
        file: 'WEB/src/app/features/gestao/dashboard.routes.ts',
        effectiveClaims: [],
        effectiveGuards: ['DefaultGuard'],
      },
    ],
    menuItems: [
      {
        route: '/dashboard/planejamento/calendario-agendamentos',
        filteringMechanism: 'MenuResolver',
      },
    ],
  };

  const rows = buildUnmappedScreenRows(webData);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].screen, '/dashboard/planejamento/calendario-agendamentos');
  assert.equal(rows[0].claimName, '(nenhuma claim explícita na rota)');
  assert.equal(rows[0].status, 'UNRESOLVED_MAPPING');
  assert.match(rows[0].webPermission, /DefaultGuard/);
  assert.deepEqual(
    buildUnmappedScreenRows(webData, [{ screen: '/planejamento/calendario-agendamentos' }]),
    [],
  );
});

test('scanUiUsagesInFile classifies disabled forms, hidden buttons and profile flags', () => {
  const sampleTs = `
    if (this.claimHelperService.deveDesabilitarFormulario('OrdemPesagem')) { this.form.disable(); }
    const ok = this.claimHelperService.validarClaims('Agendamento', 'Excluir', true);
    const ia = this.session.obterPerfilUsuarioLogado()?.permiteUtilizarIA;
  `;
  const usages = scanUiUsagesInFile('WEB/src/app/features/balanca/test.component.ts', sampleTs);
  assert.ok(usages.some((u) => u.claimName === 'OrdemPesagem' && u.behavior === 'DISABLED'));
  assert.ok(usages.some((u) => u.claimName === 'Agendamento' && u.behavior === 'BLOCKED_ACTION'));
  assert.ok(usages.some((u) => u.claimName === 'PerfilAcesso.permiteUtilizarIA' && u.behavior === 'CONDITIONAL_DATA'));
});

test('parseApiEndpointFile resolves group-level auth, OR alternative claims, exact claims and AllowAnonymous', () => {
  const sampleCs = `
    var group = app.MapGroup("/api/v1/OrdemPesagem").RequireAuthorization();
    group.MapPost("/aceitar", async (AceitarOrdemPesagemCommand cmd) => Results.Ok())
      .RequireClaimPermission("OrdemPesagem", "AceitarOrdemPesagem", ("UsuarioClaims", "SmartzAdm"));
    group.MapGet("/public", () => Results.Ok()).AllowAnonymous();
    group.MapGet("/monitor", () => Results.Ok())
      .RequireExactClaimPermission(MonitoramentoPermissions.GlobalClaim, MonitoramentoPermissions.Consultar);
  `;
  const endpoints = parseApiEndpointFile('API/SmartZ.API/Endpoints/Balanca/OrdemPesagemEndpoints.cs', sampleCs);
  assert.equal(endpoints.length, 3);
  assert.equal(endpoints[0].route, '/api/v1/OrdemPesagem/aceitar');
  assert.equal(endpoints[0].claims[0].operator, 'OR');
  assert.equal(endpoints[0].claims[0].claims.length, 2);
  assert.equal(endpoints[0].cqrsRequest, 'AceitarOrdemPesagemCommand');
  assert.equal(endpoints[1].allowAnonymous, true);
  assert.equal(endpoints[1].requiresAuthentication, false);
  assert.equal(endpoints[2].claims[0].mode, 'EXACT');
  assert.equal(endpoints[2].claims[0].claims[0].nome, 'MonitoramentoTecnicoGlobal');
});

test('validateAuthorizationMapping passes on generated ZELLA security catalogs', () => {
  const res = validateAuthorizationMapping();
  assert.deepEqual(res.errors, []);
  assert.ok(res.stats.claims > 40);
  assert.ok(res.stats.apiEndpoints > 100);
});
