import type { BrowserContext, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { stubSite, stubYouTube } from './site-stub';

const BLOCKED = /^chrome-extension:\/\/[a-z]{32}\/blocked\.html\?from=shorts$/;

test.beforeEach(async ({ context }) => {
  await stubYouTube(context);
});

// Records Shorts page requests that reach the (stubbed) network. The browser-level redirect rule stops
// them before they leave the browser; the content script only acts after the page request was made.
async function shortsRequests(context: BrowserContext): Promise<string[]> {
  const seen: string[] = [];
  await context.route(/^https?:\/\/([^/]+\.)?youtube\.com\//, (route) => {
    if (/^\/shorts(\/|$)/i.test(new URL(route.request().url()).pathname)) seen.push(route.request().url());
    return route.fallback();
  });
  return seen;
}

async function expectBlocked(page: Page) {
  await expect(page).toHaveURL(BLOCKED);
  await expect(page.getByTestId('blocked-title')).toHaveText('Driftless blocked YouTube Shorts');
}

// Typed addresses carry no initiator, which the browser's rule engine cannot tell apart from a link on
// another site, so these are blocked by the content script (see entrypoints/youtube.content/index.ts).
test('direct Shorts link is blocked', async ({ page }) => {
  for (const url of [
    'https://www.youtube.com/shorts/abc123',
    'https://youtube.com/shorts/abc123',
    'https://m.youtube.com/shorts/abc123',
    'https://www.youtube.com/shorts/abc123?feature=share',
    'https://www.youtube.com/shorts',
    'https://www.youtube.com/shorts/',
    'https://www.youtube.com/shorts?feature=share',
    'https://www.youtube.com/SHORTS/abc123',
    'https://www.youtube.com/shorts/abc123/',
    'https://www.youtube.com/shorts/abc123/?feature=share',
    'https://m.youtube.com/shorts/abc123/',
  ]) {
    await page.goto(url);
    expect(page.url(), url).toMatch(BLOCKED);
    await expect(page.getByTestId('blocked-title'), url).toBeVisible();
  }
});

test('Short opened from a YouTube page is blocked by the network rule', async ({ context, page }) => {
  const seen = await shortsRequests(context);
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-full-load').click();
  await expectBlocked(page);
  // No request for the Short left the browser: the redirect rule fired, not the content script.
  expect(seen).toEqual([]);
});

test('in-site navigation to a Short is blocked', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-link').click();
  await expectBlocked(page);
});

test('block page says it blocked a YouTube Short', async ({ page }) => {
  await page.goto('https://www.youtube.com/shorts/abc123');
  await expect(page.getByTestId('blocked-title')).toContainText('YouTube Shorts');
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-link').click();
  await expect(page.getByTestId('blocked-title')).toContainText('YouTube Shorts');
});

test('Shorts link clicked on another website is blocked', async ({ context, page }) => {
  await stubSite(
    context,
    'https://search.example',
    '<a data-testid="result" href="https://www.youtube.com/shorts/abc123">A Short</a>',
  );
  await page.goto('https://search.example/');
  await page.getByTestId('result').click();
  await expectBlocked(page);
});

test('Short opened in a new tab is blocked', async ({ context, page }) => {
  const seen = await shortsRequests(context);
  await page.goto('https://www.youtube.com/');
  const [tab] = await Promise.all([context.waitForEvent('page'), page.getByTestId('short-new-tab').click()]);
  await expectBlocked(tab);
  expect(seen).toEqual([]);
  const typed = await context.newPage();
  await typed.goto('https://www.youtube.com/shorts/abc123');
  await expectBlocked(typed);
});

test('back and forward after a block', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-link').click();
  await expectBlocked(page);
  await page.goBack();
  await expect(page).toHaveURL('https://www.youtube.com/');
  await expect(page.getByTestId('short-link')).toBeVisible();
  await page.goForward();
  await expectBlocked(page);
});

test('leaving YouTube for a /shorts/ page on another site is not blocked', async ({ context, page }) => {
  await stubSite(context, 'https://example.org', '<p data-testid="article">Article</p>');
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('leave-link').click();
  await expect(page.getByTestId('article')).toBeVisible();
  await expect(page).toHaveURL('https://example.org/shorts/article');
});

test('normal pages are untouched', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await expect(page.getByTestId('short-link')).toBeVisible();
  expect(page.url()).toBe('https://www.youtube.com/');

  await page.goto('https://www.youtube.com/watch?v=abc');
  await expect(page.getByTestId('watch-page')).toBeVisible();
  expect(page.url()).toBe('https://www.youtube.com/watch?v=abc');

  for (const path of [
    '/results?search_query=x',
    '/@channel',
    '/@channel/videos',
    '/@shorts',
    '/@shorts/videos',
    '/feed/history',
    '/shortsfan',
    '/results?search_query=youtube.com/shorts/x',
  ]) {
    const url = `https://www.youtube.com${path}`;
    await page.goto(url);
    await expect(page.getByTestId('stub-path'), path).toHaveText(path);
    expect(page.url(), path).toBe(url);
  }
});

const SHORTS_FORMS = ['/shorts', '/shorts/', '/shorts/abc123', '/shorts/abc123/', '/shorts/abc123/?feature=share'];

test('every Shorts address form is blocked from another site, from a YouTube page and inside YouTube', async ({ context, page }) => {
  const links = SHORTS_FORMS.map((p, i) => `<a data-testid="s${i}" href="https://www.youtube.com${p}">Short</a>`).join('');
  await stubSite(context, 'https://chat.example', links);
  const seen = await shortsRequests(context);
  for (const [i, path] of SHORTS_FORMS.entries()) {
    await page.goto('https://chat.example/');
    await page.getByTestId(`s${i}`).click();
    await expect(page, `other site ${path}`).toHaveURL(BLOCKED);

    // A full page load started by a YouTube page: the network rule stops it before any request.
    await page.goto('https://www.youtube.com/');
    const before = seen.length;
    await page.evaluate((p) => location.assign(p), path);
    await expect(page, `from YouTube ${path}`).toHaveURL(BLOCKED);
    expect(seen.slice(before), `from YouTube ${path}: no request left the browser`).toEqual([]);

    // Moving inside YouTube without a page load.
    await page.goto('https://www.youtube.com/');
    await page.evaluate((p) => history.pushState({}, '', p), path);
    await expect(page, `inside YouTube ${path}`).toHaveURL(BLOCKED);
  }
});

// Only /shorts, /shorts/, /shorts/<id> and /shorts/<id>/ (with a query or fragment) are Shorts addresses.
test('odd addresses that only start like /shorts are untouched, typed or opened from YouTube', async ({ page }) => {
  for (const path of ['/shorts;x', '/shorts;x/abc123', '/shorts.x', '/shorts/abc123/more']) {
    const url = `https://www.youtube.com${path}`;
    await page.goto(url);
    await expect(page.getByTestId('stub-path'), `typed ${path}`).toHaveText(path);
    expect(page.url(), `typed ${path}`).toBe(url);

    // A full page load started by a YouTube page goes through the network rule.
    await page.goto('https://www.youtube.com/');
    await page.evaluate((p) => location.assign(p), path);
    await expect(page.getByTestId('stub-path'), `from YouTube ${path}`).toHaveText(path);
    expect(page.url(), `from YouTube ${path}`).toBe(url);
  }
});

test('block page ignores unknown and inherited kinds', async ({ page, extensionId }) => {
  for (const from of ['constructor', '__proto__', 'toString', 'nonsense']) {
    await page.goto(`chrome-extension://${extensionId}/blocked.html?from=${from}`);
    await expect(page.getByTestId('blocked-title'), from).toHaveText('Driftless blocked this page');
  }
});

// A channel's Shorts tab (owner decision 2026-12-03), in every address form, by every way of arriving.
const CHANNEL_SHORTS_FORMS = [
  '/@channel/shorts',
  '/@channel/shorts/',
  '/@channel/shorts?view=0',
  '/@channel/shorts#top',
  '/channel/UC1/shorts',
  '/channel/UC1/shorts/?view=0',
  '/c/name/shorts',
  '/c/name/shorts/#top',
  '/user/name/shorts',
  '/user/name/shorts/',
];

test("every address of a channel's Shorts tab is blocked: typed, from another site, from YouTube, in a new tab and inside YouTube", async ({ context, page }) => {
  const links = CHANNEL_SHORTS_FORMS.map((p, i) => `<a data-testid="c${i}" href="https://www.youtube.com${p}">Shorts tab</a>`).join('');
  await stubSite(context, 'https://chat.example', links);
  const seen: string[] = [];
  await context.route(/^https?:\/\/([^/]+\.)?youtube\.com\/.+\/shorts/i, (route) => {
    seen.push(route.request().url());
    return route.fallback();
  });
  for (const [i, path] of CHANNEL_SHORTS_FORMS.entries()) {
    const url = `https://www.youtube.com${path}`;
    await page.goto(url);
    await expectBlocked(page);
    expect(page.url(), `typed ${path}`).toMatch(BLOCKED);

    await page.goto('https://chat.example/');
    await page.getByTestId(`c${i}`).click();
    await expect(page, `other site ${path}`).toHaveURL(BLOCKED);

    // A full page load started by a YouTube page: the network rule stops it before any request.
    await page.goto('https://www.youtube.com/');
    const before = seen.length;
    await page.evaluate((p) => location.assign(p), path);
    await expect(page, `from YouTube ${path}`).toHaveURL(BLOCKED);
    expect(seen.slice(before), `from YouTube ${path}: no request left the browser`).toEqual([]);

    // A new tab opened from a YouTube page.
    await page.goto('https://www.youtube.com/');
    await page.evaluate((p) => {
      const a = Object.assign(document.createElement('a'), { href: p, target: '_blank', textContent: 'Shorts tab in a new tab' });
      a.dataset.testid = 'channel-shorts-new-tab';
      document.body.prepend(a);
    }, path);
    const [tab] = await Promise.all([context.waitForEvent('page'), page.getByTestId('channel-shorts-new-tab').click()]);
    await expect(tab, `new tab ${path}`).toHaveURL(BLOCKED);
    expect(seen.slice(before), `new tab ${path}: no request left the browser`).toEqual([]);
    await tab.close();

    // Moving inside YouTube without a page load.
    await page.goto('https://www.youtube.com/@channel');
    await page.evaluate((p) => history.pushState({}, '', p), path);
    await expect(page, `inside YouTube ${path}`).toHaveURL(BLOCKED);
  }
});

const CHANNEL_KEEP = ['/@channel', '/@channel/videos', '/@shorts', '/@shorts/videos', '/feed/history', '/watch?v=abc', '/results?search_query=x'];

test("a channel, its other tabs, a channel named shorts, history, watch and search still open, however you arrive", async ({ context, page }) => {
  const links = CHANNEL_KEEP.map((p, i) => `<a data-testid="k${i}" href="https://www.youtube.com${p}">Page</a>`).join('');
  await stubSite(context, 'https://chat.example', links);
  const opened = async (path: string, how: string) => {
    const url = `https://www.youtube.com${path}`;
    await expect(page, `${how} ${path}`).toHaveURL(url);
    if (path.startsWith('/watch')) await expect(page.getByTestId('watch-page'), `${how} ${path}`).toBeVisible();
    else await expect(page.getByTestId('stub-path'), `${how} ${path}`).toHaveText(path);
  };
  for (const [i, path] of CHANNEL_KEEP.entries()) {
    await page.goto(`https://www.youtube.com${path}`);
    await opened(path, 'typed');

    await page.goto('https://chat.example/');
    await page.getByTestId(`k${i}`).click();
    await opened(path, 'other site');

    await page.goto('https://www.youtube.com/');
    await page.evaluate((p) => location.assign(p), path);
    await opened(path, 'from YouTube');

    // Inside YouTube: the address changes and the page stays (a block would replace the whole page).
    await page.goto('https://www.youtube.com/@channel/videos');
    await page.evaluate((p) => history.pushState({}, '', p), path);
    await page.evaluate(() => new Promise((r) => setTimeout(r, 200)));
    await expect(page, `inside YouTube ${path}`).toHaveURL(`https://www.youtube.com${path}`);
    await expect(page.getByTestId('stub-path'), `inside YouTube ${path}`).toHaveText('/@channel/videos');
  }
});

test('a /@channel/shorts page on another site is not blocked', async ({ context, page }) => {
  await stubSite(context, 'https://example.org', '<p data-testid="article">Article</p>');
  await page.goto('https://example.org/@channel/shorts');
  await expect(page.getByTestId('article')).toBeVisible();
  expect(page.url()).toBe('https://example.org/@channel/shorts');
});
