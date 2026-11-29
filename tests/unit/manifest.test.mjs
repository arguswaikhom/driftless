import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const target of ['chrome-mv3', 'edge-mv3']) {
  test(`${target} manifest asks only for the allowed permissions`, () => {
    const manifest = JSON.parse(readFileSync(`.output/${target}/manifest.json`, 'utf8'));
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.host_permissions, ['*://*.youtube.com/*', '*://*.instagram.com/*']);
    assert.deepEqual([...manifest.permissions].sort(), ['declarativeNetRequest', 'storage']);
  });
}
