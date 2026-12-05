/**
 * Campaign attribution (first touch). UTM tags from the landing URL are kept in this browser
 * for 30 days, so they survive sign-in and reach checkout, where the API stores them in the
 * Stripe metadata. Only the five utm_* values are kept; nothing personal.
 */
const KEY = 'ftsd.utm';
const TTL = 30 * 24 * 3600 * 1000;
const FIELDS = ['source', 'medium', 'campaign', 'content', 'term'] as const;
export type Utm = Partial<Record<(typeof FIELDS)[number], string>>;

/** Save the URL's utm_* tags unless an unexpired first touch is already saved. */
export function captureUtm(search: string): void {
  try {
    const q = new URLSearchParams(search);
    const utm: Utm = {};
    for (const f of FIELDS) {
      const v = q.get(`utm_${f}`);
      if (v) utm[f] = v.slice(0, 100);
    }
    if (!Object.keys(utm).length) return;
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {at: number} | null;
    if (saved && Date.now() - saved.at < TTL) return; // first touch wins
    localStorage.setItem(KEY, JSON.stringify({utm, at: Date.now()}));
  } catch {
    // storage blocked: attribution is best-effort
  }
}

export function savedUtm(): Utm | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {utm: Utm; at: number} | null;
    return saved && Date.now() - saved.at < TTL ? saved.utm : undefined;
  } catch {
    return undefined;
  }
}
