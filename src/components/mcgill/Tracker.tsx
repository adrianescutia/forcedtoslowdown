import {useEffect, useMemo, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {useCoreTests, type Membership} from '@site/src/lib/ftsdApi';
import {can, levelOf} from '@site/src/lib/access';
import {NORMS, SAMPLE, TESTS, asValues, evaluate, fmtDate, planFor, type Sex, type TestKey} from './data';
import s from './mcgill.module.css';

function mmss(sec: number): string {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function Lock(): ReactNode {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
export {Lock};

/**
 * Core endurance tracker (access levels: src/lib/access.ts).
 * Visitors see a read-only example. Community (free account) runs the tests with their own
 * times: phone stopwatch, live balance checks, benchmarks and plan, not saved. Members also
 * save every test through the API and see their progress.
 */
export default function Tracker({membership}: {membership: Membership}): ReactNode {
  const level = levelOf(membership);
  const run = can(level, 'mcgill-big-three', 'test:run');
  const member = can(level, 'mcgill-big-three', 'test:save');
  const progress = can(level, 'mcgill-big-three', 'progress');
  const preview = !!(membership.status !== 'loading' && membership.status !== 'visitor' && membership.preview);
  const [sex, setSex] = useState<Sex>('men');
  const [vals, setVals] = useState<Record<TestKey, number>>(SAMPLE);
  const [timing, setTiming] = useState<{key: TestKey; t0: number} | null>(null);
  const [now, setNow] = useState(0);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const {tests, save, error} = useCoreTests(member, preview);

  // A member starts from their latest test; visitors always see the sample.
  useEffect(() => {
    if (member && tests.length) setVals(asValues(tests[tests.length - 1]));
  }, [member, tests.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!timing) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [timing]);

  const shown = run ? vals : SAMPLE;
  const result = useMemo(() => evaluate(shown), [shown]);
  const plan = useMemo(() => planFor(shown), [shown]);
  const norms = NORMS[sex];

  function set(k: TestKey, v: number) {
    setVals((x) => ({...x, [k]: Math.max(0, Math.min(600, v || 0))}));
    setSaved('idle');
  }
  function start(k: TestKey) {
    const t = Date.now();
    setTiming({key: k, t0: t});
    setNow(t);
    setSaved('idle');
  }
  function stop() {
    if (!timing) return;
    set(timing.key, Math.floor((Date.now() - timing.t0) / 1000));
    setTiming(null);
  }
  async function onSave() {
    setSaved('saving');
    try {
      await save({date: new Date().toISOString().slice(0, 10), ...vals});
      setSaved('saved');
    } catch {
      setSaved('error');
    }
  }

  const history = progress ? [...tests].reverse() : [];
  const normMax = 220;

  return (
    <section id="tracker" aria-labelledby="tracker-title" className={clsx(s.wrap, s.section)}>
      <div className={s.headRow}>
        <div className={s.head}>
          <p className={s.kicker}>Step 2 · Core endurance tracker</p>
          <h2 id="tracker-title" className={s.h2}>Find the imbalance</h2>
          <p className={s.lead}>Enter your times. The tracker runs McGill’s three balance checks, compares you to the research benchmarks and keeps every test so you can see the trend.</p>
        </div>
        <div role="group" aria-label="Benchmarks for" className={s.segment}>
          {(['men', 'women'] as Sex[]).map((x) => (
            <button key={x} type="button" aria-pressed={sex === x} className={clsx(s.segBtn, sex === x && s.segOn)} onClick={() => setSex(x)}>
              {x === 'men' ? 'Men' : 'Women'}
            </button>
          ))}
        </div>
      </div>

      {!run && (
        <div role="note" className={s.lockBar}>
          <span className={s.lockIcon}><Lock /></span>
          <p><strong>Read-only example.</strong> You’re seeing sample results. Create a free account to test yourself: time each hold on your phone and get your own balance checks and plan.</p>
          <Link className={s.btnPrimary} to="/signin?next=/mcgill-big-three%23tracker">Test yourself free</Link>
        </div>
      )}
      {run && !member && (
        <div role="note" className={s.lockBar}>
          <span className={s.lockIcon}><Lock /></span>
          <p><strong>Free community access.</strong> Run the tests and get your results here; they aren’t saved. Members keep every test and see the trend.</p>
          <Link className={s.btnPrimary} to="/pricing">Save and compare your results · $59/year for founding members</Link>
        </div>
      )}
      {preview && <p className={s.previewNote}>Preview mode (dev only): {level} view with local data. Nothing is sent to the API.</p>}

      <div className={s.trackerGrid}>
        <form className={s.card} aria-label="Your test times" onSubmit={(e) => e.preventDefault()}>
          <div className={s.cardHead}>
            <h3>{member ? 'New test' : run ? 'Your test' : 'Example times'}</h3>
            <span className={s.mono}>{run ? new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}).toUpperCase() : 'SAMPLE'}</span>
          </div>
          <p className={s.small}>
            {run
              ? `Phone next to you? Tap Start timer when you reach the hold position and Stop the moment it breaks: the time fills in for you. Or type it.${member ? '' : ' Sample times are filled in until you replace them.'}`
              : 'With a free account you time each hold right here on your phone: tap Start, tap Stop, done.'}
          </p>
          {TESTS.map((t) => {
            const running = timing?.key === t.key;
            const secs = running ? Math.max(0, Math.floor((now - timing!.t0) / 1000)) : 0;
            const id = `t-${t.key}`;
            return (
              <div key={t.key} className={clsx(s.field, running && s.fieldRunning)}>
                <div className={s.fieldHead}>
                  <img src={t.hold.src} alt="" width={64} height={36} />
                  <label htmlFor={id}>{t.field}</label>
                </div>
                {running ? (
                  <div className={s.timerRun}>
                    <span role="timer" className={s.clock}>{mmss(secs)}</span>
                    <button type="button" className={s.btnStop} onClick={stop}>Stop: position broke</button>
                  </div>
                ) : (
                  <div className={s.fieldRow}>
                    <input
                      id={id}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={600}
                      value={shown[t.key]}
                      disabled={!run}
                      onChange={(e) => set(t.key, parseInt(e.target.value, 10))}
                      className={s.num}
                    />
                    <span className={s.small}>s</span>
                    <button type="button" className={run ? s.btnTimer : s.btnTimerOff} disabled={!run} onClick={() => start(t.key)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg>
                      {run ? (timing ? 'Start (stops the other)' : 'Start timer') : 'Timer'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {member ? (
            <>
              <button type="button" className={s.btnPrimaryWide} onClick={onSave} disabled={saved === 'saving' || !!timing}>
                {saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'Saved' : 'Save this test'}
              </button>
              {saved === 'saved' && <p role="status" className={s.ok}>Saved to your history.</p>}
              {saved === 'error' && <p role="alert" className={s.err}>Couldn’t save. Check your connection and try again.</p>}
            </>
          ) : run ? (
            <Link className={s.btnGhostWide} to="#unlock">Members save every test</Link>
          ) : (
            <Link className={s.btnGhostWide} to="/signin?next=/mcgill-big-three%23tracker">Sign in free to test yourself</Link>
          )}
        </form>

        <div className={s.stack}>
          <div className={s.card}>
            <div className={s.cardHead}><h3>The three balance checks</h3><span className={s.mono}>McGILL RATIOS</span></div>
            {result.checks.map((c) => (
              <div key={c.name} className={s.check}>
                <div className={s.checkTop}>
                  <span className={s.checkName}>{c.name}</span>
                  <span className={s.checkVal}><span className={s.mono}>{c.valueText}</span><span className={c.ok ? s.chipOk : s.chipBad}>{c.ok ? 'Balanced' : 'Imbalance'}</span></span>
                </div>
                <div className={s.meter}>
                  <div className={c.ok ? s.fillOk : s.fillBad} style={{width: `${Math.max(2, Math.min(100, c.pct))}%`}} />
                  <div className={s.mark} style={{left: 'calc(50% - 1px)'}} />
                </div>
                <p className={s.small}><strong>Target: {c.target}.</strong> {c.meaning}</p>
              </div>
            ))}
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><h3>You vs. the benchmarks</h3><span className={s.mono}>BENCHMARK · {sex.toUpperCase()}</span></div>
            {TESTS.map((t) => (
              <div key={t.key} className={s.normRow}>
                <span>{t.name.replace(' (60°)', '')}</span>
                <div className={s.meter}>
                  <div className={shown[t.key] >= norms[t.key] ? s.fillOk : s.fillWarn} style={{width: `${Math.min(100, (shown[t.key] / normMax) * 100)}%`}} />
                  <div className={s.mark} style={{left: `calc(${((norms[t.key] / normMax) * 100).toFixed(1)}% - 1px)`}} />
                </div>
                <span className={s.mono}>{shown[t.key]} / {norms[t.key]} s</span>
              </div>
            ))}
            <p className={s.small}>Black tick = benchmark mean for healthy young adults (McGill et al., 1999). A guide, not a pass mark: the balance checks matter more.</p>
          </div>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}><h3>Your progress</h3><span className={s.mono}>{progress ? `${tests.length} TESTS` : 'MEMBERS ONLY'}</span></div>
        {progress ? (
          error ? (
            <p className={s.err}>Couldn’t load your history.</p>
          ) : history.length ? (
            <div className={s.tableBox}>
              <table className={s.table}>
                <thead>
                  <tr><th scope="col">Date</th><th scope="col">Back ext.</th><th scope="col">Flexion</th><th scope="col">Side R / L</th><th scope="col">Back ext. trend</th><th scope="col">Checks</th></tr>
                </thead>
                <tbody>
                  {history.map((h, i) => {
                    const ev = evaluate(asValues(h));
                    const passed = 3 - ev.fails;
                    return (
                      <tr key={h.id ?? `${h.date}-${i}`}>
                        <td><strong>{fmtDate(h.date)}</strong></td>
                        <td className={s.mono}>{h.ext} s</td>
                        <td className={s.mono}>{h.flex} s</td>
                        <td className={s.mono}>{h.right} / {h.left} s</td>
                        <td><div className={s.trend}><div style={{width: `${Math.min(100, (h.ext / 200) * 100)}%`}} /></div></td>
                        <td><span className={passed === 3 ? s.chipOk : s.chipBad}>{passed} of 3 balanced</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={s.small}>No tests yet. Save your first one above.</p>
          )
        ) : (
          <div className={s.lockedBox}>
            <span className={s.lockIcon}><Lock /></span>
            <p>Progress history is for members. Retest every 4–6 weeks and watch the checks turn green.</p>
            <Link className={s.btnPrimary} to="#unlock">Unlock</Link>
          </div>
        )}
      </div>

      <div className={s.planCard}>
        <p className={s.kickerDark}>{run ? 'Your plan from this test' : 'Example plan from these results'}</p>
        <h3 className={s.h3Display}>{result.fails ? 'Train the weak link first' : 'You’re balanced: maintain it'}</h3>
        <div className={s.planGrid}>
          {plan.map((p) => (
            <div key={p.title} className={s.planItem}><strong>{p.title}</strong><span>{p.text}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}
