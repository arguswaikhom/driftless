import { test, expect } from './fixtures';
import { stubYouTube } from './site-stub';

test.beforeEach(async ({ context }) => {
  await stubYouTube(context);
});

test('direct Shorts link is blocked', async ({ page }) => {
  for (const url of [
    'https://www.youtube.com/shorts/abc123',
    'https://youtube.com/shorts/abc123',
    'https://m.youtube.com/shorts/abc123',
    'https://www.youtube.com/shorts/abc123?feature=share',
  ]) {
    await page.goto(url);
    expect(page.url(), url).toMatch(/^chrome-extension:\/\//);
    await expect(page.getByTestId('blocked-title')).toBeVisible();
  }
});

test('in-site navigation to a Short is blocked', async ({ page }) => {
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-link').click();
  await expect(page.getByTestId('blocked-title')).toBeVisible();
});

test('normal pages are untouched', async ({ page }) => {
  for (const path of ['/watch?v=abc', '/results?search_query=x', '/', '/@channel']) {
    await page.goto(`https://www.youtube.com${path}`);
    await page.waitForLoadState('load');
    expect(new URL(page.url()).hostname, path).toBe('www.youtube.com');
  }
  await page.goto('https://www.youtube.com/watch?v=abc');
  await expect(page.getByTestId('watch-page')).toBeVisible();
});

test('block page says it blocked a YouTube Short', async ({ page }) => {
  await page.goto('https://www.youtube.com/shorts/abc123');
  await expect(page.getByTestId('blocked-title')).toContainText('YouTube Shorts');
  await page.goto('https://www.youtube.com/');
  await page.getByTestId('short-link').click();
  await expect(page.getByTestId('blocked-title')).toContainText('YouTube Shorts');
});
