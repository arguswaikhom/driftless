// Redirects add ?from=<kind> so the page can say what it blocked. Unknown kinds fall back to "this page".
const KINDS: Record<string, string> = { shorts: 'YouTube Shorts' };
const kind = KINDS[new URLSearchParams(location.search).get('from') ?? ''] ?? 'this page';
document.querySelector('[data-testid="blocked-title"]')!.textContent = `Driftless blocked ${kind}`;
