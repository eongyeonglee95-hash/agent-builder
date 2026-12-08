import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnvironment as agentEnvironment } from '../lib/environment.mjs';

test('process settings override agent-local settings, and local overrides .env', () => {
  const directory = mkdtempSync(join(tmpdir(), 'english-env-check-'));
  try {
    writeFileSync(join(directory, '.env'), 'EXAMPLE_SETTING=base\nEXAMPLE_BASE=present\n');
    writeFileSync(join(directory, '.env.local'), 'EXAMPLE_SETTING=local\n');
    assert.equal(agentEnvironment(directory, {}).EXAMPLE_SETTING, 'local');
    const environment = agentEnvironment(directory, { EXAMPLE_SETTING: 'process' });
    assert.equal(environment.EXAMPLE_SETTING, 'process');
    assert.equal(environment.EXAMPLE_BASE, 'present');
    // Only presence is asserted; no actual shared secret value is printed or compared.
    assert.equal(typeof environment, 'object');
  } finally { rmSync(directory, { recursive: true }); }
});
