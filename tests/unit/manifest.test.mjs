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

  test(`${target} manifest blocks Shorts and Reels and keeps the block page private to YouTube and Instagram`, () => {
    const manifest = JSON.parse(readFileSync(`.output/${target}/manifest.json`, 'utf8'));
    assert.deepEqual(manifest.declarative_net_request.rule_resources, [
      { id: 'shorts', enabled: true, path: 'rules/shorts.json' },
      { id: 'reels', enabled: true, path: 'rules/reels.json' },
    ]);
    assert.deepEqual(manifest.web_accessible_resources, [
      { resources: ['blocked.html'], matches: ['*://*.youtube.com/*', '*://*.instagram.com/*'] },
    ]);
    const scripts = manifest.content_scripts.map((s) => s.matches).sort();
    assert.deepEqual(scripts, [['*://*.instagram.com/*'], ['*://*.youtube.com/*']]);
  });
}
