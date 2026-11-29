import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures';

test('extension loads with a service worker', async ({ extensionId }) => {
  expect(extensionId).toMatch(/^[a-z]{32}$/);
});

// The browser silently drops a rule whose pattern it cannot run (for example one over its size limit), so
// the in-page check would be left doing the network rule's job.
test('the browser accepts every address pattern in the blocking rules', async ({ context, extensionId }) => {
  expect(extensionId).toMatch(/^[a-z]{32}$/);
  const patterns = ['shorts', 'reels'].flatMap((name) =>
    (JSON.parse(readFileSync(`public/rules/${name}.json`, 'utf8')) as { condition: { regexFilter?: string } }[])
      .map((r) => r.condition.regexFilter)
      .filter((p): p is string => !!p),
  );
  expect(patterns.length).toBeGreaterThan(0);
  const worker = context.serviceWorkers()[0]!;
  const results = await worker.evaluate(
    (list) => Promise.all(list.map((regex) => (globalThis as any).chrome.declarativeNetRequest.isRegexSupported({ regex, isCaseSensitive: false }))),
    patterns,
  );
  for (const [i, p] of patterns.entries()) expect(results[i], p).toEqual({ isSupported: true });
});

test('block page renders', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/blocked.html`);
  await expect(page.getByTestId('blocked-title')).toContainText('Driftless');
});
