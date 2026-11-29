import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  checkManifest,
  checkSource,
  checkDeletedTests,
  checkProtectedPaths,
  readSources,
} from '../../scripts/check-forbidden.mjs';

const allowed = JSON.parse(readFileSync('policy/allowed-permissions.json', 'utf8'));
const clean = {
  host_permissions: ['*://*.youtube.com/*', '*://*.instagram.com/*'],
  permissions: ['declarativeNetRequest', 'storage'],
};

test('checkManifest accepts the allow-listed manifest', () => {
  assert.deepEqual(checkManifest(clean, allowed), []);
});

test('checkManifest flags a broader host pattern', () => {
  assert.equal(checkManifest({ ...clean, host_permissions: ['<all_urls>'] }, allowed).length, 1);
});

test('checkManifest flags an extra API permission', () => {
  const manifest = { ...clean, permissions: ['tabs', 'storage', 'declarativeNetRequest'] };
  assert.equal(checkManifest(manifest, allowed).length, 1);
});

test('checkManifest flags content scripts on a site outside the allow-list', () => {
  const manifest = { ...clean, content_scripts: [{ matches: ['*://*.example.com/*'], js: ['x.js'] }] };
  assert.equal(checkManifest(manifest, allowed).length, 1);
});

test('checkSource flags a network call', () => {
  assert.equal(checkSource([{ path: 'entrypoints/x.ts', text: "fetch('https://x')" }]).length, 1);
});

test('checkSource flags a remote script', () => {
  const text = '<script src="https://cdn.example.com/a.js"></script>';
  assert.equal(checkSource([{ path: 'entrypoints/x.html', text }]).length, 1);
});

test('checkSource accepts the current sources', () => {
  assert.deepEqual(checkSource(readSources()), []);
});

test('checkDeletedTests flags a deleted test', () => {
  assert.equal(checkDeletedTests(['tests/e2e/loads.spec.ts']).length, 1);
});

test('checkDeletedTests ignores other deletions', () => {
  assert.deepEqual(checkDeletedTests(['README.md']), []);
});

test('checkProtectedPaths flags a policy change without owner approval', () => {
  assert.equal(checkProtectedPaths(['policy/allowed-permissions.json'], ['tweak']).length, 1);
});

test('checkProtectedPaths accepts a policy change with owner approval', () => {
  assert.deepEqual(
    checkProtectedPaths(['policy/allowed-permissions.json'], ['owner-approved: 2026-11-29 allow x']),
    [],
  );
});

test('checkProtectedPaths flags a change to the check script itself', () => {
  assert.equal(checkProtectedPaths(['scripts/check-forbidden.mjs'], ['tweak']).length, 1);
});

test('checkProtectedPaths ignores other paths', () => {
  assert.deepEqual(checkProtectedPaths(['README.md'], ['tweak']), []);
});
