import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'Driftless',
    host_permissions: ['*://*.youtube.com/*', '*://*.instagram.com/*'],
    permissions: ['declarativeNetRequest', 'storage'],
  },
});
