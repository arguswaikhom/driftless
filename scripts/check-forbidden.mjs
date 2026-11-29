// Fails when a change widens permissions, adds network calls, deletes tests,
// or edits the policy or this script without owner approval.
// Usage: node scripts/check-forbidden.mjs [baseRef]   (default origin/main)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BUILDS = ['.output/chrome-mv3/manifest.json', '.output/edge-mv3/manifest.json'];
const SOURCE_DIRS = ['entrypoints', 'src'];

export function checkManifest(manifest, allowed) {
  const hosts = allowed.host_permissions ?? [];
  const asked = [
    ['permissions', manifest.permissions, allowed.permissions],
    ['optional_permissions', manifest.optional_permissions, allowed.optional_permissions],
    ['host_permissions', manifest.host_permissions, hosts],
    ['optional_host_permissions', manifest.optional_host_permissions, allowed.optional_host_permissions],
    // Content scripts grant site access at install just like host_permissions.
    ['content_scripts', manifest.content_scripts?.flatMap((s) => s.matches ?? []), hosts],
  ];
  return asked.flatMap(([key, values = [], ok = []]) =>
    values.filter((v) => !ok.includes(v)).map((v) => `manifest ${key} not allowed: ${v}`),
  );
}

// ponytail: text match, not a parser; upgrade to an AST check if it gives false alarms
const NETWORK = [
  [/\bfetch\s*\(/, 'fetch('],
  [/XMLHttpRequest/, 'XMLHttpRequest'],
  [/WebSocket/, 'WebSocket'],
  [/sendBeacon/, 'sendBeacon'],
  [/<script[^>]*\ssrc\s*=\s*["']?https?:\/\//i, 'remote script'],
  [/<link[^>]*\shref\s*=\s*["']?https?:\/\//i, 'remote stylesheet'],
  [/@import\s+(url\()?\s*["']?https?:\/\//i, 'remote stylesheet'],
  [/\bimport\b[^;]*["']https?:\/\//, 'remote script'],
];

export function checkSource(files) {
  return files.flatMap(({ path: p, text }) =>
    NETWORK.filter(([re]) => re.test(text)).map(([, what]) => `${p}: network use not allowed: ${what}`),
  );
}

export function checkDeletedTests(deletedPaths) {
  return deletedPaths.filter((p) => p.startsWith('tests/')).map((p) => `test deleted: ${p}`);
}

export function checkProtectedPaths(changedPaths, commitMessages) {
  if (commitMessages.some((m) => /owner-approved:\s*\d{4}-\d{2}-\d{2}/.test(m))) return [];
  return changedPaths
    .filter((p) => p.startsWith('policy/') || p === 'scripts/check-forbidden.mjs')
    .map((p) => `protected file changed without "owner-approved: <DECISIONS.md date>" in a commit message: ${p}`);
}

export function readSources(dirs = SOURCE_DIRS) {
  return dirs
    .filter((d) => existsSync(d))
    .flatMap((d) => readdirSync(d, { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => {
      const p = path.join(e.parentPath, e.name).replaceAll('\\', '/');
      return { path: p, text: readFileSync(p, 'utf8') };
    });
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

function lines(text) {
  return text.split('\n').filter(Boolean);
}

function main(baseRef = 'origin/main') {
  const missing = BUILDS.filter((f) => !existsSync(f));
  if (missing.length) {
    for (const f of missing) console.error(`missing build output: ${f} (run npm run build && npm run build:edge)`);
    return 1;
  }
  const allowed = JSON.parse(readFileSync('policy/allowed-permissions.json', 'utf8'));
  // --no-renames: a test moved out of tests/ must count as deleted.
  const diff = (...flags) => lines(git('diff', '--name-only', '--no-renames', ...flags, `${baseRef}...HEAD`));
  const messages = git('log', '--format=%B%x00', `${baseRef}..HEAD`).split('\0');
  const violations = [
    ...BUILDS.flatMap((f) => checkManifest(JSON.parse(readFileSync(f, 'utf8')), allowed).map((v) => `${f}: ${v}`)),
    ...checkSource(readSources()),
    ...checkDeletedTests(diff('--diff-filter=D')),
    ...checkProtectedPaths(diff(), messages),
  ];
  for (const v of violations) console.error(v);
  if (!violations.length) console.log(`check:forbidden: clean against ${baseRef}`);
  return violations.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv[2]);
