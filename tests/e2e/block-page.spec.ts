import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { stubInstagram, stubYouTube } from './site-stub';

const KINDS = [
  { from: 'shorts', title: 'Driftless blocked YouTube Shorts', label: 'Go to YouTube home', home: 'https://www.youtube.com/', homeId: 'short-link' },
  { from: 'reels', title: 'Driftless blocked Instagram Reels', label: 'Go to Instagram home', home: 'https://www.instagram.com/', homeId: 'ig-home' },
];
// Kept with the journal, outside the test runner's output folder (evidence/), which is wiped on every run.
const EVIDENCE = 'journal/evidence/2026-11-29-session-2';

const open = (page: Page, id: string, from: string) => page.goto(`chrome-extension://${id}/blocked.html?from=${from}`);

// WCAG contrast ratio of each text element's colour against the background it sits on.
function contrasts(page: Page) {
  return page.evaluate(() => {
    const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = (c: string) => {
      const [r = 0, g = 0, b = 0] = rgb(c).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => {
      const [hi = 0, lo = 0] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    return Object.fromEntries(
      ['brand', 'blocked-title', 'blocked-note', 'onward'].map((id) => {
        const s = getComputedStyle(document.querySelector(`[data-testid="${id}"]`)!);
        const bg = s.backgroundColor === 'rgba(0, 0, 0, 0)' ? bodyBg : s.backgroundColor;
        return [id, { ratio: ratio(s.color, bg), bg: lum(bg) }];
      }),
    );
  });
}

for (const k of KINDS) {
  test(`block page for ${k.from} offers one way onward, to the site's home page`, async ({ context, page, extensionId }) => {
    await stubYouTube(context);
    await stubInstagram(context);
    await open(page, extensionId, k.from);
    await expect(page.getByTestId('blocked-title')).toHaveText(k.title);
    await expect(page.locator('h1')).toHaveCount(1);
    const links = page.getByRole('link');
    await expect(links).toHaveCount(1);
    await expect(links).toHaveText(k.label);
    await expect(links).toHaveAttribute('href', k.home);
    await links.click();
    await expect(page).toHaveURL(k.home);
    await expect(page.getByTestId(k.homeId)).toBeVisible();
  });
}

test('block page for an unknown kind has a generic message and no site link', async ({ page, extensionId }) => {
  for (const from of ['nonsense', 'constructor', '__proto__', '']) {
    await open(page, extensionId, from);
    await expect(page.getByTestId('blocked-title'), from).toHaveText('Driftless blocked this page');
    await expect(page.getByTestId('blocked-note'), from).not.toBeEmpty();
    await expect(page.getByRole('link'), from).toHaveCount(0);
  }
});

test('block page has a title, a language and shows the Driftless name', async ({ page, extensionId }) => {
  await open(page, extensionId, 'shorts');
  await expect(page).toHaveTitle('Blocked by Driftless');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('brand')).toHaveText('Driftless');
});

test('block page fits a 360px-wide window without sideways scrolling', async ({ page, extensionId }) => {
  for (const [width, height] of [[360, 640], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    for (const from of ['shorts', 'reels', 'nonsense']) {
      await open(page, extensionId, from);
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scroll, `${from} at ${width}px`).toBeLessThanOrEqual(client);
      await expect(page.getByTestId('blocked-title')).toBeInViewport();
    }
  }
});

test('block page text is readable in light and dark mode', async ({ page, extensionId }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const from of ['shorts', 'reels']) {
      await open(page, extensionId, from);
      const result = await contrasts(page);
      for (const [id, { ratio, bg }] of Object.entries(result)) {
        expect(ratio, `${id} on ${from}, ${colorScheme}`).toBeGreaterThanOrEqual(4.5);
        // The page background itself follows the system setting.
        if (id === 'blocked-title') expect(bg > 0.5, `${colorScheme} background`).toBe(colorScheme === 'light');
      }
    }
  }
});

test('the onward link shows keyboard focus', async ({ page, extensionId }) => {
  await open(page, extensionId, 'shorts');
  await page.keyboard.press('Tab');
  const link = page.getByTestId('onward');
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('outline-style', 'solid');
});

test('block page makes no network requests', async ({ context, page, extensionId }) => {
  const seen: string[] = [];
  context.on('request', (r) => {
    if (!r.url().startsWith(`chrome-extension://${extensionId}/`)) seen.push(r.url());
  });
  for (const from of ['shorts', 'reels', 'nonsense']) {
    await open(page, extensionId, from);
    await page.waitForLoadState('networkidle');
  }
  expect(seen).toEqual([]);
});

test('evidence screenshots of the block page', async ({ page, extensionId }, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome', 'one set of screenshots is enough');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, extensionId, 'shorts');
  await expect(page.getByTestId('onward')).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/shorts-block-page-light.png` });
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, extensionId, 'reels');
  await expect(page.getByTestId('onward')).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/reels-block-page-dark.png` });
});
