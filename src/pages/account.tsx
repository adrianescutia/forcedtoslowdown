import {useEffect, useState, type ReactNode} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {listDownloads, openPortal, signOut, useApiBase, useMe, type Me, type PackFiles} from '@site/src/lib/ftsdApi';
import s from '@site/src/components/account/account.module.css';

const PACK_NAMES: Record<string, string> = {
  'mcgill-big-three': 'McGill Big Three',
  'handstand-foundations': 'Handstand Foundations',
  'the-basics': 'The Basics',
};
const mb = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const hasAccess = (me: Me) => me.signedIn && (me.member || me.downloads.length > 0);

export default function Account(): ReactNode {
  const base = useApiBase();
  const me = useMe();
  const [confirming, setConfirming] = useState(false);
  const [packs, setPacks] = useState<PackFiles[] | null>(null);
  const [prints, setPrints] = useState<PackFiles[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Signed out → sign in, then back here.
  useEffect(() => {
    if (me.status === 'ready' && !me.me.signedIn) window.location.replace('/signin?next=' + encodeURIComponent('/account' + window.location.search));
  }, [me]);

  // Back from Stripe: access arrives by webhook a few seconds later, so check again for ~30 s.
  useEffect(() => {
    if (me.status !== 'ready' || !me.me.signedIn) return;
    if (new URLSearchParams(window.location.search).get('checkout') !== 'success') return;
    const q = new URLSearchParams(window.location.search).get('plan') ?? '';
    const target = q.startsWith('download:') || q.startsWith('print:') ? q : q.startsWith('member-') ? 'library' : null;
    const before = me.me.entitlements.length;
    if (target && me.me.entitlements.includes(target)) {
      window.history.replaceState(null, '', '/account');
      return;
    }
    setConfirming(true);
    let tries = 0;
    const t = setInterval(async () => {
      const fresh = await me.reload();
      tries++;
      const arrived =
        !!fresh?.signedIn &&
        (target ? fresh.entitlements.includes(target) : fresh.entitlements.length > before || (tries >= 3 && hasAccess(fresh)));
      if (arrived || tries >= 15) {
        clearInterval(t);
        setConfirming(false);
        window.history.replaceState(null, '', '/account');
      }
    }, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.status]);

  const downloads = me.status === 'ready' && me.me.signedIn ? me.me.downloads.length : 0;
  const signedIn = me.status === 'ready' && me.me.signedIn;
  const printKey = me.status === 'ready' && me.me.signedIn ? (me.me.prints ?? []).join() : '';
  // Everyone signed in gets at least The Basics PDF, so this list always loads.
  useEffect(() => {
    if (!signedIn || !base) return;
    listDownloads(base).then(
      (r) => {
        setPacks(r.packs);
        setPrints(r.prints ?? []);
      },
      () => setError('Couldn’t load your downloads. Reload the page to try again.'),
    );
  }, [signedIn, downloads, printKey, base]);

  async function go(fn: () => Promise<{url: string}>) {
    setBusy(true);
    setError(null);
    try {
      window.location.assign((await fn()).url);
    } catch {
      setError('Billing is unavailable right now. Please try again in a minute.');
      setBusy(false);
    }
  }
  async function out() {
    setBusy(true);
    await signOut(base).catch(() => undefined);
    window.location.assign('/');
  }

  const m = me.status === 'ready' && me.me.signedIn ? me.me : null;
  return (
    <Layout title="Your account" description="Your Forced to Slow Down membership and downloads.">
      <main className={s.page}>
        <div className={s.wrap}>
          <div className={s.head}>
            <p className={s.kicker}>Account</p>
            <h1 className={s.h1}>{m ? 'Your account' : 'Loading…'}</h1>
            {m && <p className={s.lead}>Signed in as <strong>{m.email}</strong></p>}
            {me.status === 'offline' && <p className={s.err}>Can’t reach the members service right now. Please try again shortly.</p>}
          </div>
          {confirming && <p className={s.ok} role="status">Payment received. Confirming your access… this takes a few seconds.</p>}
          {error && <p className={s.err} role="alert">{error}</p>}

          {m && (
            <div className={s.grid}>
              <section className={s.card} aria-labelledby="membership">
                <span className={s.tag}>Membership</span>
                <h2 id="membership" className={s.h2}>{m.member ? 'Member' : 'Community'}</h2>
                <p className={s.small}>
                  {m.member
                    ? 'Every pack, live animations, the tracker and the session timer.'
                    : 'Free community account: run the McGill tests on your phone and get your own results, and The Basics animated with its wall chart. Join to save every test and unlock every pack.'}
                </p>
                <div className={s.grow} />
                {m.member ? (
                  <div className={s.row}>
                    <Link className={s.btn} to="/mcgill-big-three">Open McGill Big Three</Link>
                    {m.billing && <button className={s.btnGhost} disabled={busy} onClick={() => go(() => openPortal(base))}>Manage billing</button>}
                  </div>
                ) : (
                  <div className={s.row}>
                    <Link className={s.btn} to="/mcgill-big-three#tracker">Test yourself</Link>
                    <Link className={s.btnGhost} to="/pricing">See plans</Link>
                    {m.billing && <button className={s.btnGhost} disabled={busy} onClick={() => go(() => openPortal(base))}>Billing history</button>}
                  </div>
                )}
              </section>

              <section className={s.card} aria-labelledby="downloads">
                <span className={s.tag}>Download packs</span>
                <h2 id="downloads" className={s.h2}>{downloads ? 'Yours to keep' : 'None yet'}</h2>
                {!downloads && <p className={s.small}>One-time packs of rendered drill videos, $19 each. <Link to="/pricing#packs">See packs</Link></p>}
                {packs?.map((p) => (
                  <div key={p.feature}>
                    <p className={s.mono}>{PACK_NAMES[p.pack] ?? p.pack} · {p.version}</p>
                    {p.files.length ? (
                      <ul className={s.files}>
                        {p.files.map((f) => (
                          <li key={f.name}>
                            <a href={f.url} download={f.name}>{f.name}</a>
                            <span className={s.small}>{mb(f.size)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={s.small}>Files are being prepared. Check back soon.</p>
                    )}
                  </div>
                ))}
                {!!packs?.length && <p className={s.small}>Download links work for 15 minutes; reload this page for fresh ones.</p>}
              </section>

              <section className={s.card} aria-labelledby="prints">
                <span className={s.tag}>Printable wall charts</span>
                <h2 id="prints" className={s.h2}>Print and pin up</h2>
                <p className={s.small}>
                  {m.member
                    ? 'Every pack’s wall chart and drill guide comes with your membership.'
                    : 'The Basics is free with your account. Other packs: $5 for the wall chart alone, or included with the pack and the membership.'}
                </p>
                {prints?.map((p) => (
                  <div key={p.feature}>
                    <p className={s.mono}>{PACK_NAMES[p.pack] ?? p.pack} · {p.version}</p>
                    <ul className={s.files}>
                      {p.files.map((f) => (
                        <li key={f.name}>
                          <a href={f.url} download={f.name}>{/-a4\.pdf$/.test(f.name) ? 'Wall chart + guide (A4)' : /-letter\.pdf$/.test(f.name) ? 'Wall chart + guide (Letter)' : f.name}</a>
                          <span className={s.small}>{mb(f.size)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {prints && !prints.length && <p className={s.small}>Your wall charts are being prepared. Check back soon.</p>}
                {!m.member && <Link className={s.btnGhost} to="/pricing#packs">See wall charts and packs</Link>}
              </section>
            </div>
          )}

          {m && (
            <section className={s.card} aria-labelledby="newsletter">
              <span className={s.tag}>Email</span>
              <h2 id="newsletter" className={s.h2}>Newsletter</h2>
              <p className={s.small}>
                Your account comes with the FTSD newsletter: new drills, guides and the journey back. To stop it, use <strong>Unsubscribe</strong> at the bottom of any newsletter email; it takes effect right away and doesn’t affect your account or purchases. Sign-in codes and receipts still arrive.
              </p>
              <p className={s.small}>
                Questions about your data or want your account deleted? See the <Link to="/privacy">Privacy Policy</Link> or <a href="https://go.rebelion.la/contact-us">contact us</a>.
              </p>
            </section>
          )}

          {m && (
            <div className={s.row}>
              <button className={s.btnGhost} disabled={busy} onClick={out}>Sign out</button>
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
}
