import {useEffect, useRef, useState, type ReactNode} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {ApiError, startCheckout, useApiBase, useMe} from '@site/src/lib/ftsdApi';
import s from '@site/src/components/account/account.module.css';
import ProgressShowcase, {CompareTable} from '@site/src/components/pricing/ProgressShowcase';

const PACKS = [
  {plan: 'download:mcgill-big-three@v1', print: 'print:mcgill-big-three@v1', name: 'McGill Big Three', what: 'Curl-up, side plank and bird dog: 2D and 3D videos, landscape, portrait and square.'},
  {plan: 'download:handstand-foundations@v1', print: 'print:handstand-foundations@v1', name: 'Handstand Foundations', what: 'Wall drills and pike push-ups, levels 1 to 4: 2D and 3D videos.'},
];

export default function Pricing(): ReactNode {
  const base = useApiBase();
  const me = useMe();
  const [yearly, setYearly] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [foundingOpen, setFoundingOpen] = useState(true);
  const resumed = useRef(false);

  const signedIn = me.status === 'ready' && me.me.signedIn;
  const member = me.status === 'ready' && me.me.signedIn && me.me.member;
  const owned = (plan: string) => me.status === 'ready' && me.me.signedIn && me.me.entitlements.includes(plan);
  /** The PDF comes with the membership and with the full pack (the API's /me lists it under prints). */
  const hasPrint = (plan: string) => me.status === 'ready' && me.me.signedIn && (me.me.prints ?? []).includes(plan);

  async function buy(plan: string) {
    setError(null);
    if (!signedIn) {
      window.location.assign('/signin?next=' + encodeURIComponent(`/pricing?buy=${plan}`));
      return;
    }
    setBusy(plan);
    try {
      window.location.assign((await startCheckout(base, plan)).url);
    } catch (e) {
      setBusy(null);
      if (e instanceof ApiError && (e.code === 'already_member' || e.code === 'already_owned')) window.location.assign('/account');
      else if (e instanceof ApiError && e.code === 'founding_closed') {
        setFoundingOpen(false);
        setYearly(true);
        setError('Founding member spots are gone. The yearly plan is the next best price.');
      } else setError('Payments are unavailable right now. Please try again in a minute.');
    }
  }

  // Back from sign-in with ?buy=<plan>: continue to checkout once.
  useEffect(() => {
    if (resumed.current || me.status !== 'ready' || !me.me.signedIn) return;
    const plan = new URLSearchParams(window.location.search).get('buy');
    if (!plan) return;
    resumed.current = true;
    window.history.replaceState(null, '', '/pricing');
    void buy(plan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.status]);

  const memberPlan = yearly ? 'member-yearly' : 'member-monthly';
  return (
    <Layout title="Pricing" description="Start free. Members get every drill pack, the tracker, the session timer and printable wall charts for $12 a month or $89 a year. Or buy a pack once, or just its wall chart for $5.">
      <main className={s.page}>
        <div className={s.wrap}>
          <div className={s.head}>
            <p className={s.kicker}>Pricing</p>
            <h1 className={s.h1}>Start free.<br />Track your progress.</h1>
            <p className={s.lead}>Test yourself for free. Members save every test, see the trend and train with live animations and the guided session timer, in every drill pack, including new ones as they ship.</p>
          </div>
          {error && <p className={s.err} role="alert">{error}</p>}

          <div className={s.grid}>
            <section className={s.card} aria-labelledby="free">
              <div className={s.cardTop}><h2 id="free" className={s.h2}>Community</h2><span className={s.tag}>Free account</span></div>
              <span className={s.price}>$0</span>
              <ul className={s.list}>
                <li>Run the three McGill tests with your own times</li>
                <li>Phone stopwatch, your balance checks, benchmarks and plan</li>
                <li><strong>The Basics:</strong> the 15-Minute Foundation animated, plus its printable wall chart</li>
                <li>All the guides; no saved history</li>
              </ul>
              <div className={s.grow} />
              {signedIn ? (
                <Link className={s.btnGhost} to="/mcgill-big-three#tracker">Test yourself</Link>
              ) : (
                <Link className={s.btnGhost} to="/signin?next=/mcgill-big-three%23tracker">Create a free account</Link>
              )}
            </section>

            <section className={clsx(s.card, s.cardHot)} aria-labelledby="member">
              <div className={s.cardTop}>
                <h2 id="member" className={s.h2}>Member</h2>
                <div className={s.toggle} role="group" aria-label="Billing period">
                  <button type="button" className={clsx(!yearly && s.on)} aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
                  <button type="button" className={clsx(yearly && s.on)} aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
                </div>
              </div>
              <span className={s.price}>{yearly ? '$89' : '$12'}<span className={s.per}> / {yearly ? 'year' : 'month'}</span></span>
              <p className={s.small}>{yearly ? 'About $7.40 a month. Save 38%.' : 'Cancel anytime.'}</p>
              <ul className={s.list}>
                <li><strong>Track your progress:</strong> every test saved, trends and balance checks over time</li>
                <li>A plan that updates with each test</li>
                <li>Live coaching animations with every cue</li>
                <li>Guided session timer with sound cues</li>
                <li>Every drill pack, new packs as they ship</li>
                <li>Printable wall chart and drill guide for every pack</li>
              </ul>
              <div className={s.grow} />
              {member ? (
                <Link className={s.btn} to="/account">You’re a member · Account</Link>
              ) : (
                <button className={s.btn} disabled={!!busy || !base} onClick={() => buy(memberPlan)}>
                  {busy === memberPlan ? 'Opening checkout…' : yearly ? 'Join yearly' : 'Join monthly'}
                </button>
              )}
            </section>

            {foundingOpen && !member && (
              <section className={s.card} aria-labelledby="founding">
                <div className={s.cardTop}>
                  <h2 id="founding" className={s.h2}>Founding</h2>
                  <span className={s.tag}>First 100</span>
                </div>
                <span className={s.price}>$59<span className={s.per}> / year</span></span>
                <p className={s.small}>Everything in Member. Your price stays $59 for as long as you stay subscribed.</p>
                <div className={s.grow} />
                <button className={s.btn} disabled={!!busy || !base} onClick={() => buy('member-founding')}>
                  {busy === 'member-founding' ? 'Opening checkout…' : 'Become a founding member'}
                </button>
              </section>
            )}
          </div>

          <ProgressShowcase />

          <CompareTable />

          <div id="packs" className={s.head}>
            <h2 className={s.h2}>Download packs</h2>
            <p className={s.lead}>Prefer no subscription? Buy a pack once, $19: the rendered videos plus a printable wall chart and drill guide to pin up where you train. Or start with just the wall chart for $5. They’re yours to keep; the tracker and new drills stay with the membership.</p>
          </div>
          <div className={s.grid}>
            {PACKS.map((p) => (
              <section key={p.plan} className={s.card}>
                <div className={s.cardTop}>
                  <h3 className={s.h2}>{p.name}</h3>
                  <span className={s.tag}>v1</span>
                </div>
                <span className={s.price}>$19</span>
                <p className={s.small}>{p.what}</p>
                <ul className={s.list}>
                  <li>Videos to keep, every drill</li>
                  <li><strong>Printable wall chart</strong> + drill-by-drill guide (Letter and A4)</li>
                </ul>
                <div className={s.grow} />
                {owned(p.plan) ? (
                  <Link className={s.btnGhost} to="/account">Owned · Download</Link>
                ) : (
                  <button className={s.btnGhost} disabled={!!busy || !base} onClick={() => buy(p.plan)}>
                    {busy === p.plan ? 'Opening checkout…' : 'Buy the pack · $19'}
                  </button>
                )}
                {!owned(p.plan) &&
                  (hasPrint(p.print) ? (
                    <Link className={s.linkBtn} to="/account">Wall chart: yours · Download</Link>
                  ) : (
                    <button className={s.linkBtn} disabled={!!busy || !base} onClick={() => buy(p.print)}>
                      {busy === p.print ? 'Opening checkout…' : 'Just the printable wall chart · $5'}
                    </button>
                  ))}
              </section>
            ))}
          </div>

          <div className={s.faq}>
            <div>
              <h3>Can I cancel?</h3>
              <p>Yes, from your account, anytime. You keep access until the end of the period you paid for, and your saved tests stay yours.</p>
            </div>
            <div>
              <h3>What’s in a download pack version?</h3>
              <p>The videos as they were when you bought them. Improved or new drills come out as a new version and with the membership.</p>
            </div>
            <div>
              <h3>What’s the printable wall chart?</h3>
              <p>A PDF made to print and pin up: one page with every drill of the pack, its picture, dose and main cue, then a drill-by-drill guide with the phases, why it matters, and what to do and avoid. Letter and A4. It comes with every pack and with the membership; The Basics one is free with a community account.</p>
            </div>
            <div>
              <h3>How do I pay?</h3>
              <p>On Stripe’s secure checkout. We never see your card.</p>
            </div>
            <div>
              <h3>Is this medical advice?</h3>
              <p>No. It’s training from a runner who uses it every day. If something hurts, stop and see a professional.</p>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
