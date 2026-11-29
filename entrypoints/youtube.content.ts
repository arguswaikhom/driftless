// Full page loads of /shorts/ are redirected by public/rules/shorts.json.
// This catches YouTube's in-site navigation (history.pushState), which makes no page request.
export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  main() {
    const block = (url: string) => {
      if (new URL(url).pathname.startsWith('/shorts/')) location.replace(browser.runtime.getURL('/blocked.html?from=shorts'));
    };
    block(location.href);
    navigation.addEventListener('navigate', (e) => block(e.destination.url));
  },
});
