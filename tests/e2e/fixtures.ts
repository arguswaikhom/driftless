import path from 'node:path';
import { test as base, chromium, type BrowserContext } from '@playwright/test';

export type TestOptions = { dist: string };

export const test = base.extend<TestOptions & { context: BrowserContext; extensionId: string }>({
  // Each Playwright project (chrome, edge) sets its own build folder in playwright.config.ts.
  dist: ['.output/chrome-mv3', { option: true }],
  context: async ({ dist }, use, testInfo) => {
    const extension = path.resolve(dist);
    // channel 'chromium' runs full Chromium in new headless mode; the headless shell cannot load extensions.
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // Playwright's `video` option does not reach contexts we launch ourselves.
      recordVideo: { dir: testInfo.outputDir },
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
});

export const expect = test.expect;
