import { defineConfig } from '@playwright/test';
import type { TestOptions } from './tests/e2e/fixtures';

export default defineConfig<TestOptions>({
  testDir: 'tests/e2e',
  outputDir: 'evidence',
  use: {
    // Video actually comes from `recordVideo` in tests/e2e/fixtures.ts; this option does not reach our own context.
    video: 'on',
    screenshot: 'on',
  },
  projects: [
    { name: 'chrome', use: { dist: '.output/chrome-mv3' } },
    { name: 'edge', use: { dist: '.output/edge-mv3' } },
  ],
});
