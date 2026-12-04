/**
 * FTSD members API client (Cloudflare Worker).
 *
 * The site is static (GitHub Pages). Everything private comes from the Worker at
 * request time, with the visitor's session cookie:
 *   GET  {apiBase}/me                  → { member: boolean, name?: string }
 *   GET  {apiBase}/core-tests          → CoreTest[]           (member only)
 *   POST {apiBase}/core-tests          → CoreTest             (member only)
 *   GET  {apiBase}/media/{drillId}     → { url: string }      (short-lived signed video URL, member only)
 *
 * `apiBase` comes from docusaurus.config.ts → customFields.apiBase
 * (e.g. https://api.forcedtoslowdown.com). While it is empty, everyone is a visitor.
 * In `npm start` only, add ?preview=member to the URL to see the member view with local data.
 */
import {useEffect, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

export type CoreTest = {
  id?: string;
  date: string; // ISO date
  ext: number; // seconds, back extension (Sorensen)
  flex: number; // seconds, flexion 60°
  right: number; // seconds, side plank right side down
  left: number; // seconds, side plank left side down
};

export type Membership =
  | {status: 'loading'}
  | {status: 'visitor'}
  | {status: 'member'; name?: string; preview?: boolean};

export function useApiBase(): string {
  const {siteConfig} = useDocusaurusContext();
  return String(siteConfig.customFields?.apiBase ?? '').replace(/\/$/, '');
}

function devPreview(): boolean {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === 'member';
}

async function call<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base + path, {
    credentials: 'include', // session cookie set by the Worker (same site: *.forcedtoslowdown.com)
    headers: {'Content-Type': 'application/json'},
    ...init,
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

export function useMembership(): Membership {
  const base = useApiBase();
  const [m, setM] = useState<Membership>({status: 'loading'});
  useEffect(() => {
    if (devPreview()) return setM({status: 'member', name: 'Preview', preview: true});
    if (!base) return setM({status: 'visitor'});
    let alive = true;
    call<{member: boolean; name?: string}>(base, '/me')
      .then((r) => alive && setM(r.member ? {status: 'member', name: r.name} : {status: 'visitor'}))
      .catch(() => alive && setM({status: 'visitor'}));
    return () => {
      alive = false;
    };
  }, [base]);
  return m;
}

export function useCoreTests(enabled: boolean, preview: boolean) {
  const base = useApiBase();
  const [tests, setTests] = useState<CoreTest[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    if (preview || !base) {
      setTests(PREVIEW_HISTORY);
      return;
    }
    call<CoreTest[]>(base, '/core-tests').then(setTests, (e) => setError(String(e.message)));
  }, [enabled, preview, base]);

  async function save(t: CoreTest): Promise<void> {
    if (preview || !base) {
      setTests((xs) => [...xs, t]);
      return;
    }
    const saved = await call<CoreTest>(base, '/core-tests', {method: 'POST', body: JSON.stringify(t)});
    setTests((xs) => [...xs, saved]);
  }
  return {tests, save, error};
}

export function useMediaUrl(drillId: string, enabled: boolean): string | null {
  const base = useApiBase();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled || !base) return;
    call<{url: string}>(base, `/media/${drillId}`).then((r) => setUrl(r.url), () => setUrl(null));
  }, [drillId, enabled, base]);
  return url;
}

const PREVIEW_HISTORY: CoreTest[] = [
  {date: '2026-09-02', ext: 70, flex: 95, right: 45, left: 58},
  {date: '2026-10-14', ext: 96, flex: 118, right: 58, left: 68},
  {date: '2026-11-25', ext: 108, flex: 126, right: 66, left: 74},
];
