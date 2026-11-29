import rules from '@/public/rules/reels.json';
import { blockPages } from '@/src/block';

// Same two paths as YouTube Shorts (see youtube.content/index.ts): public/rules/reels.json rule 1 redirects
// full page loads started from Instagram; this script catches in-site navigation and typed, bookmarked or
// other-site addresses. Both use the one address pattern in reels.json: the Reels feed /reels/, and a
// single Reel at /reel/<id>, /reels/<id> or /<username>/reel/<id>. A profile's Reels tab /<username>/reels/
// is left alone.
const REEL = new RegExp(rules[0]!.condition.regexFilter, 'i');

export default defineContentScript({
  matches: ['*://*.instagram.com/*'],
  runAt: 'document_start',
  main() {
    blockPages('reels', (url) => REEL.test(url.href));
  },
});
