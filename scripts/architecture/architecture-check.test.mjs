import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeSourceFile, checkArchitecture } from './architecture-check.mjs';

test('architecture-check passes on current ZELLA-DOCS src/app codebase', () => {
  const result = checkArchitecture();
  assert.ok(result.filesChecked > 20);
  assert.deepEqual(result.violations, []);
});

test('architecture-check rejects inline template and inline styles', () => {
  const badComponent = `
    import { ChangeDetectionStrategy, Component } from '@angular/core';
    @Component({
      selector: 'zd-bad',
      standalone: true,
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<div>Inline</div>',
      styles: ['.a { color: red; }']
    })
    export class BadComponent {}
  `;
  const { violations } = analyzeSourceFile('src/app/features/home/bad.component.ts', badComponent, {
    checkDiskFiles: false,
  });
  const rules = violations.map((v) => v.rule);
  assert.ok(rules.includes('no-inline-template'));
  assert.ok(rules.includes('no-inline-styles'));
});

test('architecture-check rejects named interfaces and types inside components and services', () => {
  const badService = `
    import { Injectable } from '@angular/core';
    export interface InlineDto { id: string; }
    export type InlineKind = 'a' | 'b';
    @Injectable({ providedIn: 'root' })
    export class BadService {}
  `;
  const { violations } = analyzeSourceFile('src/app/core/services/bad.service.ts', badService, {
    checkDiskFiles: false,
  });
  assert.equal(violations.filter((v) => v.rule === 'separate-models').length, 2);
});

test('architecture-check allows interfaces and types in *.model.ts and *.types.ts', () => {
  const goodModel = `export interface GoodModel { id: string; }\nexport type GoodType = 'ok';`;
  const { violations } = analyzeSourceFile('src/app/features/home/models/good.model.ts', goodModel, {
    checkDiskFiles: false,
  });
  assert.deepEqual(violations, []);
});

test('architecture-check rejects cross-feature internal imports', () => {
  const crossImport = `
    import { HomeComponent } from '../home/home.component';
    export const ref = HomeComponent;
  `;
  const { violations } = analyzeSourceFile(
    'src/app/features/modules/bad-consumer.ts',
    crossImport,
    { checkDiskFiles: false },
  );
  assert.ok(violations.some((v) => v.rule === 'feature-boundary'));
});
