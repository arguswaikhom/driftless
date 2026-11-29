import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { LAYOUT, stubYouTube } from './site-stub';

const testIds = (prefix: string) => [...LAYOUT.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]!).filter((id) => id.startsWith(prefix));
const SHORTS = testIds('shorts-');
const KEEP = testIds('keep-');

test.beforeEach(async ({ context }) => {
  await stubYouTube(context);
});

async function expectShortsHidden(page: Page, where: string) {
  for (const id of SHORTS) await expect(page.getByTestId(id), `${where}: ${id}`).toBeHidden();
  for (const id of KEEP) await expect(page.getByTestId(id), `${where}: ${id}`).toBeVisible();
}

test('Shorts shelves, cards and the menu entry are hidden on every YouTube page', async ({ page }) => {
  expect(SHORTS.length).toBe(13);
  for (const path of ['/', '/results?search_query=x', '/watch?v=abc', '/feed/subscriptions', '/@channel', '/channel/UC1']) {
    await page.goto(`https://www.youtube.com${path}`);
    await expectShortsHidden(page, path);
  }
});

// The stand-in has both lockup variants on their own, outside any shelf or card, so each of their hiding
// rules is needed by itself.
test('a lone Shorts tile of either kind is hidden', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  for (const tag of ['ytm-shorts-lockup-view-model-v2', 'ytm-shorts-lockup-view-model']) {
    const lone = page.locator(`#contents > ${tag}`);
    await expect(lone, tag).toHaveCount(1);
    await expect(lone, tag).toBeHidden();
  }
});

test('a normal video whose description links to a Short stays visible', async ({ page }) => {
  await page.goto('https://www.youtube.com/results?search_query=x');
  for (const id of KEEP.filter((k) => k.endsWith('-shorts-in-description'))) {
    await expect(page.getByTestId(id), id).toBeVisible();
    await expect(page.getByTestId(id).locator('a[href^="/shorts/"]'), id).toBeVisible();
  }
  expect(KEEP.filter((k) => k.endsWith('-shorts-in-description')).length).toBe(3);
});

test("Shorts are already hidden when the first script in the page's head runs", async ({ page }) => {
  // The stand-in's first <head> script records the style of a Shorts shelf (see HEAD_PROBE in site-stub.ts).
  // If the stylesheet arrived any later, YouTube's own early scripts could draw Shorts that then vanish.
  await page.goto('https://www.youtube.com/');
  expect(await page.evaluate(() => (window as any).driftlessFirstLook)).toBe('none');
});

test('Shorts that YouTube adds later are hidden', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await page.evaluate(() => {
    const more = document.createElement('div');
    more.innerHTML = `
      <ytd-rich-item-renderer data-testid="late-short"><a id="thumbnail" href="/shorts/late">A late Short</a></ytd-rich-item-renderer>
      <grid-shelf-view-model data-testid="late-shelf"><ytm-shorts-lockup-view-model-v2><ytm-shorts-lockup-view-model><a href="/shorts/l2">x</a></ytm-shorts-lockup-view-model></ytm-shorts-lockup-view-model-v2></grid-shelf-view-model>
      <ytd-rich-item-renderer data-testid="late-video"><a href="/watch?v=late">A late video</a></ytd-rich-item-renderer>`;
    document.body.append(more);
    // A card whose link turns into a Short after it was added.
    document.querySelector('[data-testid="keep-video-card"] a')!.setAttribute('href', '/shorts/changed');
  });
  await expect(page.getByTestId('late-short')).toBeHidden();
  await expect(page.getByTestId('late-shelf')).toBeHidden();
  await expect(page.getByTestId('keep-video-card')).toBeHidden();
  await expect(page.getByTestId('late-video')).toBeVisible();
});

// On a channel's own Shorts tab only the Shorts thumbnails stay; the Shorts menu entries and shelves stay hidden.
async function expectChannelShortsTab(page: Page, where: string) {
  for (const id of SHORTS) {
    if (id.startsWith('shorts-thumb-')) await expect(page.getByTestId(id), `${where}: ${id}`).toBeVisible();
    else await expect(page.getByTestId(id), `${where}: ${id}`).toBeHidden();
  }
  for (const id of KEEP) await expect(page.getByTestId(id), `${where}: ${id}`).toBeVisible();
}

test("a channel's own Shorts tab shows its Shorts, also when moving there inside YouTube", async ({ page }) => {
  expect(SHORTS.filter((id) => id.startsWith('shorts-thumb-')).length).toBe(7);
  await page.goto('https://www.youtube.com/@channel/shorts');
  await expectChannelShortsTab(page, '/@channel/shorts');

  await page.evaluate(() => history.pushState({}, '', '/@channel'));
  await expectShortsHidden(page, 'moved to /@channel');

  await page.evaluate(() => history.pushState({}, '', '/@channel/shorts'));
  await expectChannelShortsTab(page, 'moved to /@channel/shorts');

  await page.evaluate(() => history.pushState({}, '', '/'));
  await expectShortsHidden(page, 'moved to /');
});

test("the Shorts menu entries stay hidden on a channel's own Shorts tab", async ({ page }) => {
  for (const path of ['/@channel/shorts', '/channel/UC1/shorts', '/c/name/shorts', '/user/name/shorts']) {
    await page.goto(`https://www.youtube.com${path}`);
    await expect(page.getByTestId('shorts-thumb-rich-item'), path).toBeVisible();
    for (const id of ['shorts-guide', 'shorts-mini']) await expect(page.getByTestId(id), `${path}: ${id}`).toBeHidden();
  }
});
