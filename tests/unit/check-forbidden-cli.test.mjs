// Runs scripts/check-forbidden.mjs end to end against throwaway git repositories.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const scriptsDir = path.resolve('scripts');
const cli = path.join(scriptsDir, 'check-forbidden.mjs');
const tmp = mkdtempSync(path.join(tmpdir(), 'driftless-cli-'));
writeFileSync(path.join(tmp, 'empty.gitconfig'), '');
// Isolate from the user's git config (hooks, signing, line endings).
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: path.join(tmp, 'empty.gitconfig'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.invalid',
};
const manifest = JSON.stringify({
  manifest_version: 3,
  host_permissions: ['*://*.youtube.com/*', '*://*.instagram.com/*'],
  permissions: ['declarativeNetRequest', 'storage'],
});

// Retries: Windows can hold a just-used git file open for a moment.
test.after(() => rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

let n = 0;
function repo() {
  const dir = path.join(tmp, `repo${n++}`);
  const files = {
    '.gitignore': '.output/\n',
    'DECISIONS.md': '| Date | Decision |\n|---|---|\n| 2026-11-29 | Stage 0 plan |\n',
    'policy/allowed-permissions.json': JSON.stringify({
      host_permissions: ['*://*.youtube.com/*', '*://*.instagram.com/*'],
      permissions: ['declarativeNetRequest', 'storage'],
      optional_host_permissions: [],
    }),
    'entrypoints/background.ts': 'export default 1;\n',
    'tests/e2e/a.spec.ts': '// a test\n',
    'README.md': 'hi\n',
    '.output/chrome-mv3/manifest.json': manifest,
    '.output/edge-mv3/manifest.json': manifest,
  };
  for (const [f, text] of Object.entries(files)) write(dir, f, text);
  git(dir, 'init', '-q');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'base');
  git(dir, 'tag', 'last-approved');
  return dir;
}
function write(dir, f, text) {
  mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
  writeFileSync(path.join(dir, f), text);
}
function git(dir, ...args) {
  return execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' });
}
function commit(dir, message) {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', message);
}
function run(dir, args = [], script = cli) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: dir, env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

test('clean change exits 0 and prints what it examined', () => {
  const dir = repo();
  write(dir, 'README.md', 'changed\n');
  commit(dir, 'docs');
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /base last-approved, 1 commit\(s\), 1 changed file\(s\) examined/);
});

test('deleted test exits 1', () => {
  const dir = repo();
  git(dir, 'rm', '-q', 'tests/e2e/a.spec.ts');
  commit(dir, 'remove test');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /test deleted: tests\/e2e\/a\.spec\.ts/);
});

test('unapproved policy edit exits 1', () => {
  const dir = repo();
  write(dir, 'policy/allowed-permissions.json', '{}');
  commit(dir, 'tweak');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /protected file changed .*policy\/allowed-permissions\.json/);
});

test('approved policy edit with a date in base DECISIONS.md exits 0', () => {
  const dir = repo();
  write(dir, 'README.md', 'changed\n');
  write(dir, 'policy/note.txt', 'x');
  commit(dir, 'tweak\n\nowner-approved: 2026-11-29');
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
});

test('approval with a date missing from base DECISIONS.md exits 1', () => {
  const dir = repo();
  // Adding the date to DECISIONS.md in the same range does not help: only the base copy counts.
  write(dir, 'DECISIONS.md', '| 2027-01-01 | self-approved |\n');
  write(dir, 'policy/note.txt', 'x');
  commit(dir, 'tweak\n\nowner-approved: 2027-01-01');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
});

test('missing build output exits 1', () => {
  const dir = repo();
  rmSync(path.join(dir, '.output/edge-mv3'), { recursive: true });
  write(dir, 'README.md', 'changed\n');
  commit(dir, 'docs');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /missing build output: \.output\/edge-mv3\/manifest\.json/);
});

test('no source files exits 1', () => {
  const dir = repo();
  git(dir, 'rm', '-q', 'entrypoints/background.ts');
  commit(dir, 'remove sources');
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /no source files found/);
});

test('empty range exits 1 unless --allow-empty', () => {
  const dir = repo();
  const r = run(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /nothing to check/);
  assert.equal(run(dir, ['--allow-empty']).code, 0);
});

test('explicit base argument wins over the tag', () => {
  const dir = repo();
  git(dir, 'rm', '-q', 'tests/e2e/a.spec.ts');
  commit(dir, 'remove test');
  git(dir, 'tag', '-f', 'last-approved');
  assert.equal(run(dir, ['--allow-empty']).code, 0);
  assert.equal(run(dir, ['HEAD~1']).code, 1);
});

test('running through a junction or symlinked path still runs the check', (t) => {
  const link = path.join(tmp, 'linked-scripts');
  try {
    symlinkSync(scriptsDir, link, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (e) {
    t.skip(`OS refused to create the link: ${e.code}`);
    return;
  }
  const dir = repo();
  git(dir, 'rm', '-q', 'tests/e2e/a.spec.ts');
  commit(dir, 'remove test');
  const r = run(dir, [], path.join(link, 'check-forbidden.mjs'));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /test deleted/);
});
