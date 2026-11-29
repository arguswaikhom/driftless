// Redirects add ?from=<kind> so the page can say what it blocked. Unknown kinds fall back to "this page"
// and get no onward link. Homes are fixed addresses, never a Shorts or Reels page.
const KINDS: Record<string, { name: string; note: string; site: string; home: string }> = {
  shorts: {
    name: 'YouTube Shorts',
    note: 'Shorts are switched off. The rest of YouTube works as usual.',
    site: 'YouTube',
    home: 'https://www.youtube.com/',
  },
  reels: {
    name: 'Instagram Reels',
    note: 'Reels are switched off. The rest of Instagram works as usual.',
    site: 'Instagram',
    home: 'https://www.instagram.com/',
  },
};
const from = new URLSearchParams(location.search).get('from') ?? '';
const kind = Object.hasOwn(KINDS, from) ? KINDS[from] : undefined;
const $ = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;

$('blocked-title').textContent = `Driftless blocked ${kind?.name ?? 'this page'}`;
$('blocked-note').textContent = kind?.note ?? 'Everything else on the web works as usual.';
const onward = $('onward') as HTMLAnchorElement;
if (kind) {
  onward.href = kind.home;
  onward.textContent = `Go to ${kind.site} home`;
  onward.hidden = false;
} else {
  onward.remove();
}
