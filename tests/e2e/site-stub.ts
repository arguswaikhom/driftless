import type { BrowserContext } from '@playwright/test';

const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>YouTube stub</title></head><body>${body}</body></html>`;

const HOME = page(`
  <h1>Home</h1>
  <a data-testid="short-link" href="/shorts/abc123">A Short</a>
  <script>
    document.querySelector('[data-testid="short-link"]').addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState({}, '', e.currentTarget.href);
    });
  </script>`);

// Answers every *.youtube.com request locally so tests never touch the live site.
export async function stubYouTube(context: BrowserContext): Promise<void> {
  await context.route(/^https?:\/\/([^/]+\.)?youtube\.com\//, (route) => {
    const { pathname } = new URL(route.request().url());
    const body =
      pathname === '/' ? HOME : pathname === '/watch' ? page('<div data-testid="watch-page">Watch</div>') : page(`<p>${pathname}</p>`);
    return route.fulfill({ contentType: 'text/html', body });
  });
}
