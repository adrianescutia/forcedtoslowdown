/**
 * FTSD members API client (Cloudflare Worker).
 *
 * The site is static (GitHub Pages). Everything private comes from the Worker at
 * request time, with the visitor's session cookie:
 *   GET  {apiBase}/me                  → { signedIn, member, name?, email?, entitlements?, downloads?, prints?, billing? }
 *   GET  {apiBase}/core-tests          → CoreTest[]           (member only)
 *   POST {apiBase}/core-tests          → CoreTest             (member only)
 *   GET  {apiBase}/drills/{pack}       → { pack, drills }     (drill data, animated in the browser; members only)
 *
 * `apiBase` comes from docusaurus.config.ts → customFields.apiBase
 * (e.g. https://api.forcedtoslowdown.com). While it is empty, everyone is a visitor.
 * In `npm start` only, add ?preview=member to the URL to see the member view with local data.
 */
import {useCallback, useEffect, useState} from 'react';
import {savedUtm} from './attribution';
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
  /** Signed in with a free account: gets each pack's community give-aways (src/lib/access.ts). */
  | {status: 'community'; name?: string; preview?: boolean}
  | {status: 'member'; name?: string; preview?: boolean};

export function useApiBase(): string {
  const {siteConfig} = useDocusaurusContext();
  return String(siteConfig.customFields?.apiBase ?? '').replace(/\/$/, '');
}

/** `npm start` only: ?preview=member or ?preview=community shows that view with local data. */
function devPreview(): 'member' | 'community' | null {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') return null;
  const p = new URLSearchParams(window.location.search).get('preview');
  return p === 'member' || p === 'community' ? p : null;
}

/** API error with the Worker's `{error, message}` body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base + path, {
    credentials: 'include', // session cookie set by the Worker (same site: *.forcedtoslowdown.com)
    headers: {'Content-Type': 'application/json'},
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as {error?: string; code?: string; message?: string};
  if (!res.ok) throw new ApiError(res.status, body.error ?? body.code, body.message ?? `${path}: ${res.status}`);
  return body as T;
}

const post = <T,>(base: string, path: string, body: unknown = {}) => call<T>(base, path, {method: 'POST', body: JSON.stringify(body)});

/** What GET /me answers. */
export type Me =
  | {signedIn: false; member: false}
  | {signedIn: true; member: boolean; name?: string; email: string; entitlements: string[]; downloads: string[]; prints: string[]; billing: boolean};

export type MeState = {status: 'loading'} | {status: 'offline'} | {status: 'ready'; me: Me};

/** The signed-in person (or not). `reload` re-asks the API, e.g. while a payment is being confirmed. */
export function useMe(): MeState & {reload: () => Promise<Me | null>} {
  const base = useApiBase();
  const [state, setState] = useState<MeState>({status: 'loading'});
  const reload = useCallback(async () => {
    if (!base) {
      setState({status: 'offline'});
      return null;
    }
    try {
      const me = await call<Me>(base, '/me');
      setState({status: 'ready', me});
      return me;
    } catch {
      setState({status: 'offline'});
      return null;
    }
  }, [base]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return {...state, reload};
}

/** Packs free for everyone signed in (same list as the API's COMMUNITY_PACKS). */
export const COMMUNITY_PACKS = ['the-basics'];

/** Does `me` hold `feature`? `library` covers every `pack:*`; community packs are open to everyone signed in. */
export function holds(me: Me, feature: string): boolean {
  if (!me.signedIn) return false;
  if (feature.startsWith('pack:') && COMMUNITY_PACKS.includes(feature.slice(5))) return true;
  return me.entitlements.includes(feature) || (feature.startsWith('pack:') && me.entitlements.includes('library'));
}

// ---- sign-in (Better Auth endpoints on the Worker) ----
export const sendCode = (base: string, email: string) => post(base, '/auth/email-otp/send-verification-otp', {email, type: 'sign-in'});
export const verifyCode = (base: string, email: string, otp: string) => post(base, '/auth/sign-in/email-otp', {email, otp});
export const sendLink = (base: string, email: string, callbackURL: string, errorCallbackURL: string) =>
  post(base, '/auth/sign-in/magic-link', {email, callbackURL, errorCallbackURL});
export const signOut = (base: string) => post(base, '/auth/sign-out');

// ---- billing ----
/** Starts Stripe Checkout; first-touch UTM tags go along so the purchase is attributed. */
export const startCheckout = (base: string, plan: string) => post<{url: string}>(base, '/billing/checkout', {plan, utm: savedUtm()});
export const openPortal = (base: string) => post<{url: string}>(base, '/billing/portal');
export type PackFiles = {feature: string; pack: string; version: string; files: {name: string; size: number; url: string}[]};
/** Download packs bought (`packs`) and printable PDFs this person can get (`prints`: members all, buyers theirs, community the free ones). */
export const listDownloads = (base: string) => call<{packs: PackFiles[]; prints?: PackFiles[]; expiresAt: number}>(base, '/downloads');

/** Only same-site paths may be a return target ("/x", not "//x" or "https://…"). */
export function safeNext(next: string | null | undefined, fallback = '/account'): string {
  return next && /^\/(?![\/\\])/.test(next) ? next : fallback;
}

/**
 * Access for a page: `member` when they hold `feature` (or the library; any membership when no
 * feature is given), `community` when signed in without it, `visitor` otherwise.
 */
export function useMembership(feature?: string): Membership {
  const me = useMe();
  const preview = devPreview();
  if (preview) return {status: preview, name: 'Preview', preview: true};
  if (me.status === 'loading') return {status: 'loading'};
  if (me.status === 'offline' || !me.me.signedIn) return {status: 'visitor'};
  const ok = feature ? holds(me.me, feature) : me.me.member;
  return ok ? {status: 'member', name: me.me.name} : {status: 'community', name: me.me.name};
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

/** A pack's drill definitions (paid data from the API), animated in the browser by the Brasa engine. */
export type DrillData = {id: string; title?: string; viewBox?: number[]; poses: Record<string, unknown>; phases: {label: string; seconds: number; cue?: string}[]};
export function useDrills(pack: string, enabled: boolean): Record<string, DrillData> | null {
  const base = useApiBase();
  const [drills, setDrills] = useState<Record<string, DrillData> | null>(null);
  useEffect(() => {
    if (!enabled || !base) return;
    call<{drills: Record<string, DrillData>}>(base, `/drills/${pack}`).then((r) => setDrills(r.drills), () => setDrills(null));
  }, [pack, enabled, base]);
  return drills;
}

export type PackData = {pack: {id: string; title: string; drills: string[]}; drills: Record<string, DrillData>};
/**
 * A pack's drills for the site: 'full' (animations; members, pack owners, community packs) or
 * 'preview' (one still pose per drill; any signed-in person). Null mode = don't load.
 */
export function usePack(pack: string, mode: 'full' | 'preview' | null): PackData | null {
  const base = useApiBase();
  const [data, setData] = useState<PackData | null>(null);
  useEffect(() => {
    setData(null);
    if (!mode || !base) return;
    call<PackData>(base, mode === 'full' ? `/drills/${pack}` : `/drills/${pack}/preview`).then(setData, () => setData(null));
  }, [pack, mode, base]);
  return data;
}

const PREVIEW_HISTORY: CoreTest[] = [
  {date: '2026-09-02', ext: 70, flex: 95, right: 45, left: 58},
  {date: '2026-10-14', ext: 96, flex: 118, right: 58, left: 68},
  {date: '2026-11-25', ext: 108, flex: 126, right: 66, left: 74},
];
