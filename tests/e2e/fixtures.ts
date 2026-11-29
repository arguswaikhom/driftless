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
      rmSync(dir, { recursive: true, force: true });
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
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
});

export const expect = test.expect;
