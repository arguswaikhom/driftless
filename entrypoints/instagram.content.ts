import rules from '@/public/rules/reels.json';
import { blockPages } from '@/src/block';

// Same two paths as YouTube Shorts (see youtube.content/index.ts): public/rules/reels.json rule 1 redirects
// full page loads started from Instagram; this script catches in-site navigation and typed, bookmarked or
// other-site addresses. Both use the one address pattern in reels.json, which blocks:
// - the Reels feed /reels/ and anything under it, such as a single Reel at /reels/<id>/;
// - a single Reel at /reel/<id>/ or /<username>/reel/<id>/.
// It leaves alone /reel/ with no id (the profile of an account named "reel") and every profile's Reels tab
// /<username>/reels/, including /reel/reels/.
// ponytail: right after /reel/ an id counts only from 6 characters (Reel ids are far longer), which frees
// /reel/reels/. Spelling out "any id except reels" exceeds the browser's size limit for rule patterns
// (isRegexSupported: memoryLimitExceeded), and the rule is then silently dropped. If Instagram ever uses
// ids under 6 characters, split the rule instead.
// /reels/reels/ is ambiguous: a page under the Reels feed, or the Reels tab of an account named "reels".
// It stays blocked, because everything under /reels/ is the feed.
const REEL = new RegExp(rules[0]!.condition.regexFilter, 'i');

export default defineContentScript({
  matches: ['*://*.instagram.com/*'],
  runAt: 'document_start',
  main() {
    blockPages('reels', (url) => REEL.test(url.href));
  },
});
