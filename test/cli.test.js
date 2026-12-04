import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/cli');
const cli = join(dirname(require.resolve('@custom-elements-manifest/analyzer/package.json')), 'cem.js');

test('works through `cem analyze`, configured in custom-elements-manifest.config.js', () => {
  const out = mkdtempSync(join(tmpdir(), 'cem-plugin-lit-property-type-'));

  try {
    execFileSync(process.execPath, [cli, 'analyze', '--outdir', relative(fixture, out), '--quiet'], {
      cwd: fixture,
      stdio: 'pipe'
    });
    const manifest = JSON.parse(readFileSync(join(out, 'custom-elements.json'), 'utf8'));
    const el = manifest.modules[0].declarations[0];

    assert.deepEqual(el.members.find(item => item.name === 'duration').type, { text: 'number' });
    assert.deepEqual(el.attributes.find(item => item.name === 'duration').type, { text: 'number' });
    assert.deepEqual(el.attributes.find(item => item.name === 'is-open').type, { text: 'boolean' });
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
