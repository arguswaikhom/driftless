// Usage: node scripts/check-forbidden.mjs [baseRef] [--allow-empty]
// baseRef defaults to the tag `last-approved` if it exists, else origin/main.
// Always runs: no "am I the entry module" guard, so links and path aliases cannot skip the check.
import { main } from './forbidden-lib.mjs';

process.exitCode = main(process.argv.slice(2));
