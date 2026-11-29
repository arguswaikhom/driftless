import { test, expect } from './fixtures';

test('extension loads with a service worker', async ({ extensionId }) => {
  expect(extensionId).toMatch(/^[a-z]{32}$/);
});

test('block page renders', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/blocked.html`);
  await expect(page.getByTestId('blocked-title')).toContainText('Driftless');
});
