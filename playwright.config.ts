import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'evidence',
  use: {
    video: 'on',
    screenshot: 'on',
  },
});
