import type { BrowserContext, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { INSTAGRAM_KEEP_PATHS, REEL_PATHS, stubInstagram, stubSite } from './site-stub';

const BLOCKED = /^chrome-extension:\/\/[a-z]{32}\/blocked\.html\?from=reels$/;
const HOME = 'https://www.instagram.com/';

test.beforeEach(async ({ context }) => {
  await stubInstagram(context);
});

// Records Instagram page requests that reach the (stubbed) network, other than the home page. The
// browser-level redirect rule stops Reels requests before they leave the browser; the content script only
// acts after the page request was made.
async function instagramRequests(context: BrowserContext): Promise<string[]> {
  const seen: string[] = [];
  await context.route(/^https?:\/\/([^/]+\.)?instagram\.com\//, (route) => {
    if (new URL(route.request().url()).pathname !== '/') seen.push(route.request().url());
    return route.fallback();
  });
  return seen;
}

async function expectBlocked(page: Page, what = '') {
  await expect(page, what).toHaveURL(BLOCKED);
  await expect(page.getByTestId('blocked-title'), what).toHaveText('Driftless blocked Instagram Reels');
}

test('typed or bookmarked Reels addresses are blocked', async ({ page }) => {
  for (const url of [
    'https://www.instagram.com/reels/',
    'https://www.instagram.com/reels',
    'https://instagram.com/reels/',
    'https://www.instagram.com/reels/?igsh=x',
    'https://www.instagram.com/reel/abc123/',
    'https://www.instagram.com/reel/abc123',
    'https://instagram.com/reel/abc123/?igsh=x',
    'https://www.instagram.com/reels/abc123/',
    'https://instagram.com/reels/abc123',
    'https://www.instagram.com/someone/reel/abc123/',
    'https://instagram.com/someone/reel/abc123?utm_source=ig',
    'https://www.instagram.com/REEL/abc123/',
    'https://www.instagram.com/reels/reels/',
    'https://www.instagram.com/reel/reel/abc123/',
  ]) {
    await page.goto(url);
    await expectBlocked(page, url);
  }
});

// Fails if public/rules/reels.json is removed: the content script would still block, but only after the
// request for the Reel had left the browser.
test('Reel opened from an Instagram page is blocked by the network rule', async ({ context, page }) => {
  const seen = await instagramRequests(context);
  for (const path of REEL_PATHS) {
    await page.goto(HOME);
    await page.locator(`[data-load="${path}"]`).click();
    await expectBlocked(page, path);
  }
  expect(seen).toEqual([]);
});

// Fails if the in-site check is removed: pushState makes no page request, so only the content script sees it.
test('moving to a Reel inside Instagram is blocked', async ({ context, page }) => {
  const seen = await instagramRequests(context);
  for (const path of REEL_PATHS) {
    await page.goto(HOME);
    await page.locator(`[data-inside="${path}"]`).click();
    await expectBlocked(page, path);
  }
  expect(seen).toEqual([]);
});

test('Reels link clicked on another website is blocked', async ({ context, page }) => {
  const links = REEL_PATHS.map((p, i) => `<a data-testid="r${i}" href="https://www.instagram.com${p}">Reel</a>`).join('');
  await stubSite(context, 'https://chat.example', links);
  for (const [i, path] of REEL_PATHS.entries()) {
    await page.goto('https://chat.example/');
    await page.getByTestId(`r${i}`).click();
    await expectBlocked(page, path);
  }
});

test('Reel opened in a new tab is blocked', async ({ context, page }) => {
  const seen = await instagramRequests(context);
  await page.goto(HOME);
  const [tab] = await Promise.all([context.waitForEvent('page'), page.getByTestId('reel-new-tab').click()]);
  await expectBlocked(tab);
  expect(seen).toEqual([]);
  const typed = await context.newPage();
  await typed.goto('https://www.instagram.com/reel/abc123/');
  await expectBlocked(typed);
});

test('back and forward after a block', async ({ page }) => {
  // Moved inside Instagram.
  await page.goto(HOME);
  await page.locator('[data-inside="/reel/abc123/"]').click();
  await expectBlocked(page);
  await page.goBack();
  await expect(page).toHaveURL(HOME);
  await expect(page.getByTestId('ig-home')).toBeVisible();
  await page.goForward();
  await expectBlocked(page);

  // Full page load from Instagram.
  await page.goto(HOME);
  await page.locator('[data-load="/someone/reel/abc123/"]').click();
  await expectBlocked(page);
  await page.goBack();
  await expect(page).toHaveURL(HOME);
  await expect(page.getByTestId('ig-home')).toBeVisible();
});

test('other Instagram pages are untouched, typed or moved to inside the site', async ({ page }) => {
  for (const path of INSTAGRAM_KEEP_PATHS) {
    const url = `https://www.instagram.com${path}`;
    await page.goto(url);
    if (path === '/') await expect(page.getByTestId('ig-home')).toBeVisible();
    else await expect(page.getByTestId('stub-path'), path).toHaveText(path);
    expect(page.url(), path).toBe(url);
  }
  for (const path of INSTAGRAM_KEEP_PATHS.filter((p) => p !== '/')) {
    await page.goto(HOME);
    await page.locator(`[data-inside="${path}"]`).click();
    await expect(page, path).toHaveURL(`https://www.instagram.com${path}`);
    await expect(page.getByTestId('ig-home'), path).toBeVisible();

    await page.goto(HOME);
    await page.locator(`[data-load="${path}"]`).click();
    await expect(page.getByTestId('stub-path'), path).toHaveText(path);
    expect(page.url(), path).toBe(`https://www.instagram.com${path}`);
  }
});

test('/reel/ and /reels/ pages on other sites are not blocked, also when leaving Instagram', async ({ context, page }) => {
  await stubSite(context, 'https://example.org', '<p data-testid="article">Article</p>');
  for (const url of ['https://example.org/reel/article', 'https://example.org/reels/']) {
    await page.goto(url);
    await expect(page.getByTestId('article'), url).toBeVisible();
    expect(page.url(), url).toBe(url);
  }
  for (const [id, url] of [['leave-reel', 'https://example.org/reel/article'], ['leave-reels', 'https://example.org/reels/']]) {
    await page.goto(HOME);
    await page.getByTestId(id!).click();
    await expect(page.getByTestId('article'), url).toBeVisible();
    await expect(page).toHaveURL(url!);
  }
});
