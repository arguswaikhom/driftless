import type { BrowserContext } from '@playwright/test';

const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>YouTube stub</title></head><body>${body}</body></html>`;

// YouTube's menus, Shorts in each markup variant seen on the real site, and normal videos next to them.
// data-testid "shorts-*" must be hidden by the extension; "keep-*" must stay visible.
export const LAYOUT = `
  <ytd-guide-renderer>
    <ytd-guide-entry-renderer data-testid="keep-guide-home"><a id="endpoint" title="Home" href="/">Home</a></ytd-guide-entry-renderer>
    <ytd-guide-entry-renderer data-testid="shorts-guide"><a id="endpoint" title="Shorts">Shorts</a></ytd-guide-entry-renderer>
    <ytd-guide-entry-renderer data-testid="keep-guide-subs"><a id="endpoint" title="Subscriptions" href="/feed/subscriptions">Subscriptions</a></ytd-guide-entry-renderer>
  </ytd-guide-renderer>
  <ytd-mini-guide-renderer>
    <ytd-mini-guide-entry-renderer data-testid="keep-mini-home" aria-label="Home"><a title="Home" href="/">Home</a></ytd-mini-guide-entry-renderer>
    <ytd-mini-guide-entry-renderer data-testid="shorts-mini" aria-label="Shorts"><a title="Shorts" href="/shorts/">Shorts</a></ytd-mini-guide-entry-renderer>
    <ytd-mini-guide-entry-renderer data-testid="keep-mini-subs" aria-label="Subscriptions"><a title="Subscriptions" href="/feed/subscriptions">Subscriptions</a></ytd-mini-guide-entry-renderer>
  </ytd-mini-guide-renderer>
  <div id="contents">
    <grid-shelf-view-model data-testid="shorts-grid-shelf"><h2>Shorts</h2>
      <ytm-shorts-lockup-view-model-v2><ytm-shorts-lockup-view-model>
        <a href="/shorts/s1">thumb</a><h3><a href="/shorts/s1">A Short</a></h3>
      </ytm-shorts-lockup-view-model></ytm-shorts-lockup-view-model-v2>
    </grid-shelf-view-model>
    <grid-shelf-view-model data-testid="keep-grid-shelf"><h2>People also watched</h2>
      <ytd-video-renderer data-testid="keep-grid-shelf-video"><a href="/watch?v=v0">A video in a shelf</a></ytd-video-renderer>
    </grid-shelf-view-model>
    <ytd-rich-shelf-renderer is-shorts data-testid="shorts-rich-shelf"><a href="/shorts/s2">A Short</a></ytd-rich-shelf-renderer>
    <ytd-reel-shelf-renderer data-testid="shorts-reel-shelf"><a href="/shorts/s3">A Short</a></ytd-reel-shelf-renderer>
    <ytd-rich-section-renderer data-testid="shorts-rich-section"><h2>Shorts</h2><ytd-rich-shelf-renderer is-shorts><a href="/shorts/s4">A Short</a></ytd-rich-shelf-renderer></ytd-rich-section-renderer>
    <ytd-rich-section-renderer data-testid="keep-rich-section"><ytd-rich-shelf-renderer><a href="/watch?v=v5">A video in a section</a></ytd-rich-shelf-renderer></ytd-rich-section-renderer>
    <ytd-rich-item-renderer data-testid="shorts-rich-item"><a href="/shorts/s6">A Short card</a></ytd-rich-item-renderer>
    <ytd-video-renderer data-testid="shorts-video-card"><a href="/shorts/s7">A Short result</a></ytd-video-renderer>
    <ytd-compact-video-renderer data-testid="shorts-compact-card"><a href="/shorts/s8">A Short in the sidebar</a></ytd-compact-video-renderer>
    <ytd-rich-item-renderer data-testid="keep-rich-item"><a href="/watch?v=v1">A video card</a></ytd-rich-item-renderer>
    <ytd-video-renderer data-testid="keep-video-card"><a href="/watch?v=v2">A video result</a></ytd-video-renderer>
    <ytd-compact-video-renderer data-testid="keep-compact-card"><a href="/watch?v=v3">A video in the sidebar</a></ytd-compact-video-renderer>
  </div>`;

const HOME = page(`
  <h1>Home</h1>
  <a data-testid="short-link" href="/shorts/abc123">A Short</a>
  <a data-testid="short-full-load" href="/shorts/abc123">A Short (full page load)</a>
  <a data-testid="short-new-tab" href="/shorts/abc123" target="_blank">A Short in a new tab</a>
  <a data-testid="leave-link" href="https://example.org/shorts/article">An article elsewhere</a>
  <script>
    document.querySelector('[data-testid="short-link"]').addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState({}, '', e.currentTarget.href);
    });
  </script>`);

// Answers every *.youtube.com request locally so tests never touch the live site.
export async function stubYouTube(context: BrowserContext): Promise<void> {
  await context.route(/^https?:\/\/([^/]+\.)?youtube\.com\//, (route) => {
    const { pathname, search } = new URL(route.request().url());
    const body =
      pathname === '/'
        ? HOME
        : pathname === '/watch'
          ? page('<div data-testid="watch-page">Watch</div>')
          : page(`<p data-testid="stub-path"></p><script>document.currentScript.previousElementSibling.textContent = ${JSON.stringify(pathname + search)}</script>`);
    return route.fulfill({ contentType: 'text/html', body: body.replace('</body>', `${LAYOUT}</body>`) });
  });
}

// Instagram home with every Reels address form. data-inside links move inside the site without a page
// load (history.pushState), as Instagram does; data-load links do a full page load.
export const REEL_PATHS = ['/reels/', '/reel/abc123/', '/reels/abc123/', '/someone/reel/abc123/', '/reel/abc123/?igsh=x'];
export const INSTAGRAM_KEEP_PATHS = ['/', '/p/abc123/', '/direct/inbox/', '/someone/', '/explore/', '/stories/someone/123/', '/accounts/login/', '/someone/reels/', '/reelsfan/'];
const INSTAGRAM_HOME = page(`
  <h1 data-testid="ig-home">Instagram</h1>
  ${[...REEL_PATHS, ...INSTAGRAM_KEEP_PATHS].map((p) => `<a data-inside="${p}" href="${p}">${p}</a> <a data-load="${p}" href="${p}">${p} (page load)</a>`).join('\n')}
  <a data-testid="reel-new-tab" href="/reel/abc123/" target="_blank">A Reel in a new tab</a>
  <a data-testid="leave-reel" href="https://example.org/reel/article">A /reel/ page elsewhere</a>
  <a data-testid="leave-reels" href="https://example.org/reels/">A /reels/ page elsewhere</a>
  <script>
    for (const a of document.querySelectorAll('[data-inside]')) a.addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState({}, '', e.currentTarget.href);
    });
  </script>`);

// Answers every *.instagram.com request locally so tests never touch the live site.
export async function stubInstagram(context: BrowserContext): Promise<void> {
  await context.route(/^https?:\/\/([^/]+\.)?instagram\.com\//, (route) => {
    const { pathname, search } = new URL(route.request().url());
    const body =
      pathname === '/'
        ? INSTAGRAM_HOME
        : page(`<p data-testid="stub-path"></p><script>document.currentScript.previousElementSibling.textContent = ${JSON.stringify(pathname + search)}</script>`);
    return route.fulfill({ contentType: 'text/html', body });
  });
}

// Answers requests to a non-YouTube site with a page whose body is `html`.
export async function stubSite(context: BrowserContext, origin: string, html: string): Promise<void> {
  await context.route(`${origin}/**`, (route) => route.fulfill({ contentType: 'text/html', body: page(html) }));
}
