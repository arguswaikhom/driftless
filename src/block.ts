import { browser } from 'wxt/browser';

// Shared by the site content scripts. Sends the tab to the block page when `isBlocked(url)` holds, on the
// first load and on every in-site navigation (history.pushState, no page request).
export function blockPages(kind: string, isBlocked: (url: URL) => boolean) {
  const check = () => {
    if (isBlocked(new URL(location.href))) location.replace(browser.runtime.getURL(`/blocked.html?from=${kind}` as '/blocked.html'));
  };
  check();
  // After the address change commits, so the previous page stays in the back history.
  navigation.addEventListener('currententrychange', check);
}
