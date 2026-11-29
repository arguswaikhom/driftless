// Library for scripts/check-forbidden.mjs. Fails a change that widens permissions,
// adds network calls, deletes tests, or edits protected files without owner approval.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BUILDS = ['.output/chrome-mv3/manifest.json', '.output/edge-mv3/manifest.json'];
const SOURCE_DIRS = ['entrypoints', 'src'];
const PROTECTED_FILES = [
  'scripts/check-forbidden.mjs',
  'scripts/forbidden-lib.mjs',
  'package.json',
  'playwright.config.ts',
  '.npmrc',
];
const DATE = /\d{4}-\d{2}-\d{2}/g;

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

// Approval = a commit-message line starting "owner-approved: YYYY-MM-DD" whose date is in approvedDates
// (the dates in DECISIONS.md at the base ref, supplied by the CLI).
export function checkProtectedPaths(changedPaths, commitMessages, approvedDates) {
  const claimed = commitMessages.flatMap((m) =>
    [...m.matchAll(/^owner-approved:[ \t]*(\d{4}-\d{2}-\d{2})/gm)].map((x) => x[1]),
  );
  if (claimed.some((d) => approvedDates.includes(d))) return [];
  return changedPaths
    .filter((p) => p.startsWith('policy/') || PROTECTED_FILES.includes(p))
    .map(
      (p) =>
        `protected file changed without an "owner-approved: <date>" line whose date is in DECISIONS.md at the base: ${p}`,
    );
}

export function readSources(root = process.cwd(), dirs = SOURCE_DIRS) {
  return dirs
    .filter((d) => existsSync(path.join(root, d)))
    .flatMap((d) => readdirSync(path.join(root, d), { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => {
      const full = path.join(e.parentPath, e.name);
      return { path: path.relative(root, full).replaceAll('\\', '/'), text: readFileSync(full, 'utf8') };
    });
}

// Runs the whole check in the repository that contains `cwd`. Returns the exit code.
export function main(args, cwd = process.cwd()) {
  try {
    return run(args, cwd);
  } catch (e) {
    console.error(`check:forbidden: error: ${e.message}`);
    return 1;
  }
}

function run(args, cwd) {
  const git = (...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const root = git('rev-parse', '--show-toplevel').trim();
  const allowEmpty = args.includes('--allow-empty');
  const hasTag = (() => {
    try {
      git('rev-parse', '-q', '--verify', 'refs/tags/last-approved');
      return true;
    } catch {
      return false;
    }
  })();
  const base = args.find((a) => !a.startsWith('--')) ?? (hasTag ? 'last-approved' : 'origin/main');

  const commits = Number(git('rev-list', '--count', `${base}..HEAD`).trim());
  // --no-renames: a test moved out of tests/ must count as deleted. -z: paths unquoted, NUL-separated.
  const diff = (...flags) =>
    git('diff', '--name-only', '-z', '--no-renames', ...flags, `${base}...HEAD`).split('\0').filter(Boolean);
  const changed = diff();
  console.log(`check:forbidden: base ${base}, ${commits} commit(s), ${changed.length} changed file(s) examined`);
  const missing = BUILDS.filter((f) => !existsSync(path.join(root, f)));
  if (missing.length) {
    for (const f of missing) console.error(`missing build output: ${f} (run npm run build && npm run build:edge)`);
    return 1;
  }
  if (commits === 0 && !allowEmpty) {
    console.error(`nothing to check: no commits between ${base} and HEAD (pass --allow-empty to accept)`);
    return 1;
  }

  let decisions = '';
  try {
    decisions = git('show', `${base}:DECISIONS.md`);
  } catch {}
  const approvedDates = decisions.match(DATE) ?? [];
  const messages = git('log', '--format=%B%x00', `${base}..HEAD`).split('\0');
  const sources = readSources(root);
  const allowed = JSON.parse(readFileSync(path.join(root, 'policy/allowed-permissions.json'), 'utf8'));

  const violations = [
    ...BUILDS.flatMap((f) =>
      checkManifest(JSON.parse(readFileSync(path.join(root, f), 'utf8')), allowed).map((v) => `${f}: ${v}`),
    ),
    ...(sources.length ? checkSource(sources) : [`no source files found in ${SOURCE_DIRS.join('/, ')}/`]),
    ...checkDeletedTests(diff('--diff-filter=D')),
    ...checkProtectedPaths(changed, messages, approvedDates),
  ];
  for (const v of violations) console.error(v);
  if (!violations.length) console.log('check:forbidden: clean');
  return violations.length ? 1 : 0;
}
