import path from 'node:path';
import { test as base, chromium, type BrowserContext } from '@playwright/test';

const dist = path.resolve(process.env.DRIFTLESS_DIST ?? '.output/chrome-mv3');

export const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  context: async ({}, use, testInfo) => {
    // channel 'chromium' runs full Chromium in new headless mode; the headless shell cannot load extensions.
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // Playwright's `video` option does not reach contexts we launch ourselves.
      recordVideo: { dir: testInfo.outputDir },
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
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
