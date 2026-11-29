import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test as base, chromium, type BrowserContext } from '@playwright/test';

export type TestOptions = { dist: string };

export const test = base.extend<
  { context: BrowserContext; extensionId: string },
  TestOptions & { extension: string }
>({
  // Each Playwright project (chrome, edge) sets its own build folder in playwright.config.ts.
  dist: ['.output/chrome-mv3', { option: true, scope: 'worker' }],
  // Chromium writes its rule index (_metadata/) into the extension folder it loads. Parallel browsers
  // sharing one folder race on that file and sometimes load without the extension, so each worker
  // loads its own copy.
  extension: [
    async ({ dist }, use) => {
      const dir = mkdtempSync(path.join(os.tmpdir(), 'driftless-'));
      cpSync(path.resolve(dist), dir, { recursive: true, filter: (src) => path.basename(src) !== '_metadata' });
      await use(dir);
      // Windows can hold a file in the folder open for a moment after the browser closes.
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
    { scope: 'worker' },
  ],
  context: async ({ extension }, use, testInfo) => {
    // channel 'chromium' runs full Chromium in new headless mode; the headless shell cannot load extensions.
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // Playwright's `video` option does not reach contexts we launch ourselves.
      recordVideo: { dir: testInfo.outputDir },
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    // Every test needs the extension. If it did not load, say so at once instead of letting each test wait
    // for its own time-out and fail on some unrelated expectation.
    const loaded =
      context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker', { timeout: 10_000 }).catch(() => null));
    if (!loaded) {
      await context.close();
      throw new Error(`Driftless did not load in the test browser: no extension service worker within 10 s (build folder ${extension}).`);
    }
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    await use(new URL(context.serviceWorkers()[0]!.url()).host);
  },
});

export const expect = test.expect;
