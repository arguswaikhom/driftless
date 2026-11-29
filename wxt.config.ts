import { defineConfig } from 'wxt';

const SITES = ['*://*.youtube.com/*', '*://*.instagram.com/*'];

export default defineConfig({
  manifest: {
    name: 'Driftless',
    host_permissions: SITES,
    permissions: ['declarativeNetRequest', 'storage'],
    declarative_net_request: {
      rule_resources: [
        { id: 'shorts', enabled: true, path: 'rules/shorts.json' },
        { id: 'reels', enabled: true, path: 'rules/reels.json' },
      ],
    },
    // The redirect rule and the content script send YouTube and Instagram tabs to the block page.
    // Reachable only from those two sites, so other websites cannot detect Driftless.
    web_accessible_resources: [{ resources: ['blocked.html'], matches: SITES }],
  },
});
