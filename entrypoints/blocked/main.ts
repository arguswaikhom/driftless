// Redirects add ?from=<kind> so the page can say what it blocked. Unknown kinds fall back to "this page".
const KINDS: Record<string, string> = { shorts: 'YouTube Shorts', reels: 'Instagram Reels' };
const from = new URLSearchParams(location.search).get('from') ?? '';
const kind = Object.hasOwn(KINDS, from) ? KINDS[from] : 'this page';
document.querySelector('[data-testid="blocked-title"]')!.textContent = `Driftless blocked ${kind}`;
