import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rules = JSON.parse(readFileSync('public/rules/shorts.json', 'utf8'));
// The browser matches with RE2; for this pattern RE2 and JavaScript agree, and a browser test checks that the
// browser accepts it. The content script uses the same string.
const SHORTS = new RegExp(rules[0].condition.regexFilter, 'i');

const BLOCKED = [
  'https://www.youtube.com/shorts',
  'https://www.youtube.com/shorts/',
  'https://www.youtube.com/shorts/abc123',
  'https://www.youtube.com/shorts?feature=share',
  'https://www.youtube.com/shorts/?feature=share',
  'https://www.youtube.com/shorts/abc123?feature=share',
  'https://www.youtube.com/shorts#top',
  'https://www.youtube.com/shorts/abc123#t=1',
  'https://youtube.com/shorts/abc123',
  'https://m.youtube.com/shorts/abc123',
  'http://www.youtube.com/shorts/abc123',
  'https://www.youtube.com/SHORTS/abc123',
  // A trailing slash after the id.
  'https://www.youtube.com/shorts/abc123/',
  'https://www.youtube.com/shorts/abc123/?feature=share',
  'https://www.youtube.com/shorts/abc123/#t=1',
  'https://m.youtube.com/shorts/abc123/',
];

const ALLOWED = [
  'https://www.youtube.com/',
  'https://www.youtube.com/watch?v=abc123',
  'https://www.youtube.com/@channel/shorts',
  'https://www.youtube.com/shortsfan',
  'https://www.youtube.com/shorts;x',
  'https://www.youtube.com/shorts;x/abc123',
  'https://www.youtube.com/shorts.x',
  'https://www.youtube.com/shorts-x',
  'https://www.youtube.com/shorts%2Fabc123',
  'https://www.youtube.com/shorts/abc123/more',
  'https://www.youtube.com/shorts/abc123//',
  'https://www.youtube.com/shorts//',
  'https://www.youtube.com/shorts/abc123/;x',
  'https://www.youtube.com/results?search_query=youtube.com/shorts/x',
  'https://example.org/shorts/abc123',
  'https://youtube.com.example.org/shorts/abc123',
  'https://notyoutube.com/shorts/abc123',
  'https://example.org/?u=https://www.youtube.com/shorts/abc123',
];

test('Shorts rule matches every Shorts address', () => {
  for (const url of BLOCKED) assert.ok(SHORTS.test(url), url);
});

test('Shorts rule leaves every other address alone', () => {
  for (const url of ALLOWED) assert.ok(!SHORTS.test(url), url);
});

test('Shorts rules redirect YouTube loads and let other-site loads reach the content script', () => {
  const [redirect, allow] = rules;
  assert.equal(redirect.action.type, 'redirect');
  assert.equal(redirect.action.redirect.extensionPath, '/blocked.html?from=shorts');
  assert.deepEqual(redirect.condition.resourceTypes, ['main_frame']);
  assert.equal(allow.action.type, 'allow');
  assert.equal(allow.condition.domainType, 'thirdParty');
  assert.equal(allow.condition.regexFilter, redirect.condition.regexFilter);
  assert.deepEqual(allow.condition.resourceTypes, ['main_frame']);
  assert.ok(allow.priority > redirect.priority);
});
