import './hide-shorts.css';

// Two paths send a Shorts tab to the block page:
// - public/rules/shorts.json (rule 1) redirects full page loads typed in or started from YouTube itself.
// - This script catches the rest: YouTube's in-site navigation (history.pushState, no page request) and
//   Shorts links followed from other websites. The browser refuses to redirect those to the block page,
//   because it is web-accessible only to YouTube and Instagram, so rule 2 lets them load and this
//   script, running on YouTube, navigates to the block page before the page's own scripts run.
// Both paths match /shorts and anything under it, ignoring letter case.
const isShorts = (url: URL) =>
  /(^|\.)youtube\.com$/.test(url.hostname) && /^\/shorts(\/|$)/i.test(url.pathname);

// A channel's own Shorts tab, e.g. /@name/shorts. hide-shorts.css leaves this page alone.
const isChannelShortsTab = (url: URL) => /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/shorts\/?$/i.test(url.pathname);

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  main() {
    const check = () => {
      const url = new URL(location.href);
      if (isShorts(url)) location.replace(browser.runtime.getURL('/blocked.html?from=shorts'));
      document.documentElement.toggleAttribute('data-driftless-channel-shorts', isChannelShortsTab(url));
    };
    check();
    // After the address change commits, so the previous page stays in the back history.
    navigation.addEventListener('currententrychange', check);
  },
});
