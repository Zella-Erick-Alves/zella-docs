import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  CONFIG_GENERATED_DIR,
  scanApiConfigurations,
  scanWebEnvironments,
  validateConfigurationCatalog,
} from './configuration/scan-configuration.mjs';
import {
  MOD_GENERATED_DIR,
  validateModularizationCatalog,
} from './modularization/scan-modularization.mjs';
import {
  ESC_GENERATED_DIR,
  validateEscalationCatalog,
} from './escalation/scan-escalation.mjs';
import {
  API_GENERATED_DIR,
  validateBackendArchitectureCatalogs,
} from './architecture/scan-backend-architecture.mjs';
import {
  INT_GENERATED_DIR,
  validateIntegrationCatalog,
} from './integrations/scan-integrations.mjs';

test('validateConfigurationCatalog passes on generated catalogs and has zero leaked secrets', () => {
  const res = validateConfigurationCatalog(CONFIG_GENERATED_DIR);
  assert.deepEqual(res.errors, []);
});

test('scanWebEnvironments and scanApiConfigurations sanitize sensitive keys on synthetic fixture', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zella-config-fixture-'));
  try {
    fs.mkdirSync(path.join(tmp, 'WEB', 'src', 'environments'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'WEB', 'src', 'app'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'API', 'SmartZ.API'), { recursive: true });

    fs.writeFileSync(
      path.join(tmp, 'WEB', 'src', 'environments', 'environment.common.ts'),
      `export const environmentCommon = {\n  urlAPI: 'https://example.local',\n  esriApiKey: 'SYNTHETIC_KEY_ONLY',\n};\n`,
    );
    fs.writeFileSync(
      path.join(tmp, 'WEB', 'src', 'environments', 'environment.prod.ts'),
      `export const environment = { ...environmentCommon, urlAPI: 'https://prod.local' };\n`,
    );
    fs.writeFileSync(
      path.join(tmp, 'API', 'SmartZ.API', 'appsettings.json'),
      JSON.stringify({
        AllowedHosts: '*',
        ConnectionStrings: { DefaultConnection: 'Server=fake;User=fake;' },
        AuthenticationSettings: { ChaveCriptografia: 'synthetic-only' },
      }),
    );

    const web = scanWebEnvironments(tmp);
    const api = scanApiConfigurations(tmp);

    const esri = web.keys.find((k) => k.key === 'esriApiKey');
    assert.equal(esri?.sensitivity, 'sensitive');
    assert.ok(!JSON.stringify(web).includes('SYNTHETIC_KEY_ONLY'));

    const jwtKey = api.keys.find((k) => k.key === 'AuthenticationSettings:ChaveCriptografia');
    assert.equal(jwtKey?.sensitivity, 'sensitive');
    assert.equal(jwtKey?.sampleValue, '<REDACTED_SECRET>');
    assert.ok(!JSON.stringify(api).includes('synthetic-only'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validateModularizationCatalog, Escalation, BackendArchitecture and Integrations pass', () => {
  assert.deepEqual(validateModularizationCatalog(MOD_GENERATED_DIR).errors, []);
  assert.deepEqual(validateEscalationCatalog(ESC_GENERATED_DIR).errors, []);
  assert.deepEqual(validateBackendArchitectureCatalogs(API_GENERATED_DIR).errors, []);
  assert.deepEqual(validateIntegrationCatalog(INT_GENERATED_DIR).errors, []);
});
