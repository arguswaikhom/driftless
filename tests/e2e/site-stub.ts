import type { BrowserContext } from '@playwright/test';

const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>YouTube stub</title></head><body>${body}</body></html>`;

// YouTube's menus, Shorts in each markup variant seen on the real site, and normal videos next to them.
// data-testid "shorts-*" must be hidden by the extension; "keep-*" must stay visible.
// A card's own thumbnail and title links carry id="thumbnail" / "video-title" as on the real site.
// The channel tab bar, the filter chips and the item sections copy the real markup seen on 2026-12-03.
export const LAYOUT = `
  <style>/* YouTube's own spacing and divider under each section, so an emptied section would still show. */
    ytd-item-section-renderer { display: block; padding: 8px 0; border-bottom: 1px solid #ccc; }</style>
  <tp-yt-paper-tabs id="tabs"><div id="tabsContainer"><div id="tabsContent"><yt-tab-group-shape><div role="tablist">
    <yt-tab-shape role="tab" tab-title="Home" data-testid="keep-channel-tab-home"><div>Home</div></yt-tab-shape>
    <yt-tab-shape role="tab" tab-title="Videos" data-testid="keep-channel-tab-videos"><div>Videos</div></yt-tab-shape>
    <yt-tab-shape role="tab" tab-title="Shorts" data-testid="shorts-channel-tab"><div>Shorts</div></yt-tab-shape>
    <yt-tab-shape role="tab" tab-title="Live" data-testid="keep-channel-tab-live"><div>Live</div></yt-tab-shape>
    <yt-tab-shape role="tab" tab-title="Playlists" data-testid="keep-channel-tab-playlists"><div>Playlists</div></yt-tab-shape>
    <yt-tab-shape role="tab" tab-title="Posts" data-testid="keep-channel-tab-posts"><div>Posts</div></yt-tab-shape>
  </div></yt-tab-group-shape></div></div></tp-yt-paper-tabs>
  <chip-bar-view-model><div role="tablist">
    ${['All', 'Videos', 'Shorts', 'Podcasts'].map((label) => `<div class="ytChipBarViewModelChipWrapper" role="presentation" data-testid="${label === 'Shorts' ? 'shorts-chip' : `keep-chip-${label.toLowerCase()}`}"><chip-view-model><chip-shape><button class="ytChipShapeButtonReset" role="tab" aria-label="${label}">${label}</button></chip-shape></chip-view-model></div>`).join('\n    ')}
  </div></chip-bar-view-model>
  <ytd-item-section-renderer data-testid="shorts-item-section"><div id="contents">
    <ytd-reel-shelf-renderer data-testid="shorts-item-section-shelf">
      <div id="header"><div><h2><yt-formatted-string id="title" data-testid="shorts-item-section-heading">Shorts</yt-formatted-string></h2></div></div>
      <yt-horizontal-list-renderer is-channel><div id="scroll-outer-container"><div id="scroll-container"><div id="items">
        <ytm-shorts-lockup-view-model-v2><ytm-shorts-lockup-view-model><a href="/shorts/s16">A Short on a channel</a></ytm-shorts-lockup-view-model></ytm-shorts-lockup-view-model-v2>
      </div></div></div></yt-horizontal-list-renderer>
    </ytd-reel-shelf-renderer>
  </div></ytd-item-section-renderer>
  <ytd-item-section-renderer data-testid="keep-item-section-mixed"><div id="contents">
    <ytd-reel-shelf-renderer data-testid="shorts-item-section-mixed-shelf">
      <div id="header"><div><h2><yt-formatted-string id="title">Shorts</yt-formatted-string></h2></div></div>
      <yt-horizontal-list-renderer is-channel><div id="scroll-outer-container"><div id="scroll-container"><div id="items">
        <ytm-shorts-lockup-view-model-v2><ytm-shorts-lockup-view-model><a href="/shorts/s17">A Short in history</a></ytm-shorts-lockup-view-model></ytm-shorts-lockup-view-model-v2>
      </div></div></div></yt-horizontal-list-renderer>
    </ytd-reel-shelf-renderer>
    <ytd-video-renderer data-testid="keep-item-section-video"><a id="thumbnail" href="/watch?v=v9">thumb</a><a id="video-title" href="/watch?v=v9">A watched video</a></ytd-video-renderer>
  </div></ytd-item-section-renderer>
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
    <ytd-rich-item-renderer data-testid="shorts-thumb-rich-item"><a id="thumbnail" href="/shorts/s6">thumb</a><a id="video-title-link" href="/shorts/s6">A Short card</a></ytd-rich-item-renderer>
    <ytd-video-renderer data-testid="shorts-thumb-video-card"><a id="thumbnail" href="/shorts/s7">thumb</a><a id="video-title" href="/shorts/s7">A Short result</a></ytd-video-renderer>
    <ytd-compact-video-renderer data-testid="shorts-thumb-compact-card"><a id="thumbnail" href="/shorts/s8">A Short in the sidebar</a></ytd-compact-video-renderer>
    <ytd-grid-video-renderer data-testid="shorts-thumb-grid-card"><a id="video-title" href="/shorts/s9">A Short in a grid</a></ytd-grid-video-renderer>
    <ytd-rich-item-renderer data-testid="shorts-thumb-rich-item-lockup"><div id="content"><ytm-shorts-lockup-view-model-v2><a href="/shorts/s10">A Short tile</a></ytm-shorts-lockup-view-model-v2></div><button>Menu</button></ytd-rich-item-renderer>
    <ytm-shorts-lockup-view-model-v2 data-testid="shorts-thumb-lockup-v2"><a href="/shorts/s11">A lone Short tile</a></ytm-shorts-lockup-view-model-v2>
    <ytm-shorts-lockup-view-model data-testid="shorts-thumb-lockup"><a href="/shorts/s12">A lone older Short tile</a></ytm-shorts-lockup-view-model>
    <ytd-rich-item-renderer data-testid="keep-rich-item"><a id="thumbnail" href="/watch?v=v1">thumb</a><a id="video-title-link" href="/watch?v=v1">A video card</a></ytd-rich-item-renderer>
    <ytd-video-renderer data-testid="keep-video-card"><a id="thumbnail" href="/watch?v=v2">thumb</a><a id="video-title" href="/watch?v=v2">A video result</a></ytd-video-renderer>
    <ytd-compact-video-renderer data-testid="keep-compact-card"><a id="thumbnail" href="/watch?v=v3">A video in the sidebar</a></ytd-compact-video-renderer>
    <ytd-grid-video-renderer data-testid="keep-grid-card"><a id="video-title" href="/watch?v=v4">A video in a grid</a></ytd-grid-video-renderer>
    <!-- Normal videos that merely mention a Short, e.g. in the description snippet of a search result -->
    <ytd-video-renderer data-testid="keep-video-card-shorts-in-description"><a id="thumbnail" href="/watch?v=v6">thumb</a><a id="video-title" href="/watch?v=v6">A video result</a>
      <div class="metadata-snippet-container">See also <a href="/shorts/s13">my Short</a></div></ytd-video-renderer>
    <ytd-rich-item-renderer data-testid="keep-rich-item-shorts-in-description"><a id="thumbnail" href="/watch?v=v7">thumb</a><a id="video-title-link" href="/watch?v=v7">A video card</a>
      <span>Also on <a href="/shorts/s14">Shorts</a></span></ytd-rich-item-renderer>
    <ytd-compact-video-renderer data-testid="keep-compact-card-shorts-in-description"><a id="thumbnail" href="/watch?v=v8">A video in the sidebar</a>
      <span><a href="/shorts/s15">#shorts</a></span></ytd-compact-video-renderer>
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
    return route.fulfill({ contentType: 'text/html', body: body.replace('</title>', `</title>${HEAD_PROBE}`).replace('</body>', `${LAYOUT}</body>`) });
  });
}

// The first script in the page's <head>, as YouTube's own scripts would be: records whether a Shorts shelf
// is already hidden at that moment, before any of the page body exists.
const HEAD_PROBE = `<script>{
  const shelf = document.createElement('ytd-reel-shelf-renderer');
  document.documentElement.append(shelf);
  window.driftlessFirstLook = getComputedStyle(shelf).display;
  shelf.remove();
}</script>`;

// Instagram home with every Reels address form. data-inside links move inside the site without a page
// load (history.pushState), as Instagram does; data-load links do a full page load.
// /reels/reels/ is ambiguous (under the feed, or the Reels tab of an account named "reels") and stays blocked.
export const REEL_PATHS = ['/reels/', '/reel/abc123/', '/reels/abc123/', '/someone/reel/abc123/', '/reel/abc123/?igsh=x', '/reels/reels/',
  // The same single-Reel forms without a trailing slash.
  '/reel/abc123', '/reels/abc123', '/someone/reel/abc123'];
export const INSTAGRAM_KEEP_PATHS = ['/', '/p/abc123/', '/direct/inbox/', '/someone/', '/explore/', '/stories/someone/123/', '/accounts/login/', '/someone/reels/', '/reelsfan/',
  // The profile and the Reels tab of an account named "reel".
  '/reel/', '/reel/reels/',
  // Odd separators are not path boundaries.
  '/reels;x'];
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
