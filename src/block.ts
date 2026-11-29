import { browser } from 'wxt/browser';

// Shared by the site content scripts. Sends the tab to the block page when `isBlocked(url)` holds, on the
// first load and on every in-site navigation (history.pushState, no page request). `onUrl` runs for every
// address the tab shows, for page-specific marks.
export function blockPages(kind: string, isBlocked: (url: URL) => boolean, onUrl?: (url: URL) => void) {
  const check = () => {
    const url = new URL(location.href);
    if (isBlocked(url)) location.replace(browser.runtime.getURL(`/blocked.html?from=${kind}` as '/blocked.html'));
    onUrl?.(url);
  };
  check();
  // After the address change commits, so the previous page stays in the back history.
  navigation.addEventListener('currententrychange', check);
}
