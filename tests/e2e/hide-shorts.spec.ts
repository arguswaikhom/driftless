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
  expect(SHORTS.length).toBe(9);
  for (const path of ['/', '/results?search_query=x', '/watch?v=abc', '/feed/subscriptions', '/@channel', '/channel/UC1']) {
    await page.goto(`https://www.youtube.com${path}`);
    await expectShortsHidden(page, path);
  }
});

test('Shorts are hidden as soon as the page markup is in, before any page script', async ({ page }) => {
  // Read when the markup has just been parsed; the stylesheet must already apply.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as any).firstLook = getComputedStyle(document.querySelector('ytd-reel-shelf-renderer')!).display;
    });
  });
  await page.goto('https://www.youtube.com/');
  expect(await page.evaluate(() => (window as any).firstLook)).toBe('none');
});

test('Shorts that YouTube adds later are hidden', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await page.evaluate(() => {
    const more = document.createElement('div');
    more.innerHTML = `
      <ytd-rich-item-renderer data-testid="late-short"><a href="/shorts/late">A late Short</a></ytd-rich-item-renderer>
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

test("a channel's own Shorts tab is untouched, also when moving there inside YouTube", async ({ page }) => {
  await page.goto('https://www.youtube.com/@channel/shorts');
  for (const id of SHORTS) await expect(page.getByTestId(id), id).toBeVisible();

  await page.evaluate(() => history.pushState({}, '', '/@channel'));
  await expectShortsHidden(page, 'moved to /@channel');

  await page.evaluate(() => history.pushState({}, '', '/@channel/shorts'));
  await expect(page.getByTestId('shorts-rich-item')).toBeVisible();

  await page.evaluate(() => history.pushState({}, '', '/'));
  await expectShortsHidden(page, 'moved to /');
});
