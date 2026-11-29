import type { BrowserContext } from '@playwright/test';

const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>YouTube stub</title></head><body>${body}</body></html>`;

const HOME = page(`
  <h1>Home</h1>
  <a data-testid="short-link" href="/shorts/abc123">A Short</a>
  <a data-testid="short-full-load" href="/shorts/abc123">A Short (full page load)</a>
  <a data-testid="short-new-tab" href="/shorts/abc123" target="_blank">A Short in a new tab</a>
  <a data-testid="leave-link" href="https://example.org/shorts/article">An article elsewhere</a>
  <script>
    document.querySelector('[data-testid="short-link"]').addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState({}, '', e.currentTarget.href);
    });
  </script>`);

// Answers every *.youtube.com request locally so tests never touch the live site.
export async function stubYouTube(context: BrowserContext): Promise<void> {
  await context.route(/^https?:\/\/([^/]+\.)?youtube\.com\//, (route) => {
    const { pathname, search } = new URL(route.request().url());
    const body =
      pathname === '/'
        ? HOME
        : pathname === '/watch'
          ? page('<div data-testid="watch-page">Watch</div>')
          : page(`<p data-testid="stub-path"></p><script>document.currentScript.previousElementSibling.textContent = ${JSON.stringify(pathname + search)}</script>`);
    return route.fulfill({ contentType: 'text/html', body });
  });
}

// Answers requests to a non-YouTube site with a page whose body is `html`.
export async function stubSite(context: BrowserContext, origin: string, html: string): Promise<void> {
  await context.route(`${origin}/**`, (route) => route.fulfill({ contentType: 'text/html', body: page(html) }));
}
