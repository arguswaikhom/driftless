import './hide-shorts.css';
import rules from '@/public/rules/shorts.json';
import { blockPages } from '@/src/block';

// Two paths send a Shorts tab to the block page:
// - public/rules/shorts.json rule 1 redirects full page loads started from YouTube itself.
// - This script catches the rest: YouTube's in-site navigation (history.pushState, no page request), and
//   typed, bookmarked or other-site Shorts addresses. The browser refuses to redirect those to the block
//   page, because it is web-accessible only to YouTube and Instagram, so rule 2 lets them load and this
//   script, running on YouTube, navigates to the block page before the page's own scripts run.
// Both paths use the one address pattern in shorts.json, ignoring letter case: /shorts, /shorts/,
// /shorts/<id> and /shorts/<id>/, each with or without a query or fragment. Nothing else, such as /shorts;x
// or /shorts/a/b.
const SHORTS = new RegExp(rules[0]!.condition.regexFilter, 'i');
const isShorts = (url: URL) => SHORTS.test(url.href);

// A channel's own Shorts tab, e.g. /@name/shorts. hide-shorts.css leaves this page alone.
const isChannelShortsTab = (url: URL) => /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/shorts\/?$/i.test(url.pathname);

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  main() {
    blockPages('shorts', isShorts, (url) =>
      document.documentElement.toggleAttribute('data-driftless-channel-shorts', isChannelShortsTab(url)),
    );
  },
});
