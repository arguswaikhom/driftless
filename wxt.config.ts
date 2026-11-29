import { defineConfig } from 'wxt';

const SITES = ['*://*.youtube.com/*', '*://*.instagram.com/*'];

export default defineConfig({
  manifest: {
    name: 'Driftless',
    host_permissions: SITES,
    permissions: ['declarativeNetRequest', 'storage'],
    declarative_net_request: {
      rule_resources: [{ id: 'shorts', enabled: true, path: 'rules/shorts.json' }],
    },
    // The redirect rule and the content script send YouTube tabs to the block page.
    web_accessible_resources: [{ resources: ['blocked.html'], matches: SITES }],
  },
});
