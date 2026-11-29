import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rules = JSON.parse(readFileSync('public/rules/reels.json', 'utf8'));
// The browser matches with RE2; for this pattern RE2 and JavaScript agree. The content script uses the same string.
const REEL = new RegExp(rules[0].condition.regexFilter, 'i');

const BLOCKED = [
  'https://www.instagram.com/reels/',
  'https://www.instagram.com/reels',
  'https://instagram.com/reels/',
  'https://www.instagram.com/reels/?igsh=x',
  'https://www.instagram.com/reels?igsh=x',
  'https://www.instagram.com/reel/abc123/',
  'https://www.instagram.com/reel/abc123',
  'https://instagram.com/reel/abc123/?igsh=x',
  'https://www.instagram.com/reels/abc123/',
  'https://www.instagram.com/someone/reel/abc123/',
  'https://instagram.com/some.one_2/reel/abc123?utm_source=ig',
  'https://www.instagram.com/REEL/abc123/',
  'https://m.instagram.com/reel/abc123/',
  'https://www.instagram.com/reels#top',
];

const ALLOWED = [
  'https://www.instagram.com/',
  'https://www.instagram.com/p/abc123/',
  'https://www.instagram.com/direct/inbox/',
  'https://www.instagram.com/someone/',
  'https://www.instagram.com/someone/reels/',
  'https://www.instagram.com/someone/reels',
  'https://www.instagram.com/explore/',
  'https://www.instagram.com/stories/someone/123/',
  'https://www.instagram.com/accounts/login/',
  'https://www.instagram.com/reelsfan/',
  'https://www.instagram.com/reelmaker/',
  'https://www.instagram.com/explore/search/?q=/reel/x',
  'https://example.org/reel/abc123/',
  'https://example.org/reels/',
  'https://instagram.com.example.org/reel/abc123/',
  'https://notinstagram.com/reel/abc123/',
  'https://example.org/?u=https://www.instagram.com/reel/abc123/',
];

test('Reels rule matches every Reels address', () => {
  for (const url of BLOCKED) assert.ok(REEL.test(url), url);
});

test('Reels rule leaves every other address alone', () => {
  for (const url of ALLOWED) assert.ok(!REEL.test(url), url);
});

test('Reels rules redirect Instagram loads and let other-site loads reach the content script', () => {
  const [redirect, allow] = rules;
  assert.equal(redirect.action.type, 'redirect');
  assert.equal(redirect.action.redirect.extensionPath, '/blocked.html?from=reels');
  assert.deepEqual(redirect.condition.resourceTypes, ['main_frame']);
  assert.equal(allow.action.type, 'allow');
  assert.equal(allow.condition.domainType, 'thirdParty');
  assert.equal(allow.condition.regexFilter, redirect.condition.regexFilter);
  assert.deepEqual(allow.condition.resourceTypes, ['main_frame']);
  assert.ok(allow.priority > redirect.priority);
});
