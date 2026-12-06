import type {ReactNode} from 'react';
import {evaluate, fmtDate, type TestKey} from '@site/src/components/mcgill/data';
import s from './pricing.module.css';

/** Sample member history (illustration): the same checks the tracker runs on real tests. */
const HISTORY: {date: string; v: Record<TestKey, number>}[] = [
  {date: '2026-09-02', v: {ext: 70, flex: 95, right: 45, left: 58}},
  {date: '2026-10-14', v: {ext: 88, flex: 92, right: 64, left: 66}},
  {date: '2026-11-25', v: {ext: 110, flex: 100, right: 78, left: 80}},
];
const MAX = 130;

const LOOP = [
  {n: '1', t: 'Test', d: 'Three holds, timed on your phone. Your balance checks and plan appear on the spot.'},
  {n: '2', t: 'Train', d: 'Live animations and the guided session timer with sound cues: hold, relax, next side, without looking at the screen.'},
  {n: '3', t: 'Retest', d: 'Every 4–6 weeks. Each test is saved, so you see exactly what changed and what to work on next.'},
];

export default function ProgressShowcase(): ReactNode {
  const rows = HISTORY.map((h) => ({...h, ev: evaluate(h.v)}));
  return (
    <section className={s.band} aria-labelledby="progress-title">
      <div className={s.split}>
        <div className={s.copy}>
          <p className={s.kicker}>Members only · Your progress</p>
          <h2 id="progress-title" className={s.h2}>See your back get stronger</h2>
          <p className={s.lead}>
            A single test tells you where you are. The membership tells you <strong>where you’re going</strong>: every test you take is saved, the balance checks are tracked over time, and your plan updates with each result.
          </p>
          <ul className={s.points}>
            <li><strong>Your history, saved.</strong> Every test with its date, hold times and checks.</li>
            <li><strong>Trends you can feel.</strong> Watch the hold times climb and the imbalances turn green.</li>
            <li><strong>A plan from your numbers.</strong> Train the weak link first; maintain when you’re balanced.</li>
            <li><strong>Every pack, same idea.</strong> New drill packs come with the same test, train, retest loop.</li>
          </ul>
        </div>

        <figure className={s.chartCard} aria-label="Example: a member’s progress over three tests">
          <div className={s.chartHead}><span>EXAMPLE MEMBER</span><span>3 TESTS</span></div>
          <p className={s.chartTitle}>Back extension hold</p>
          <div className={s.bars}>
            {rows.map((r) => (
              <div key={r.date} className={s.barCol}>
                <span className={s.barVal}>{r.v.ext}s</span>
                <div className={s.barTrack}><div className={s.bar} style={{height: `${(r.v.ext / MAX) * 100}%`}} /></div>
                <span className={s.barDate}>{fmtDate(r.date)}</span>
              </div>
            ))}
          </div>
          <p className={s.chartTitle}>Balance checks</p>
          <ul className={s.checkRows}>
            {rows.map((r) => {
              const ok = 3 - r.ev.fails;
              return (
                <li key={r.date}>
                  <span>{fmtDate(r.date)}</span>
                  <span className={s.dots} aria-hidden="true">
                    {r.ev.checks.map((c) => <i key={c.short} className={c.ok ? s.dotOk : s.dotBad} />)}
                  </span>
                  <span className={ok === 3 ? s.chipOk : s.chipBad}>{ok} of 3 balanced</span>
                </li>
              );
            })}
          </ul>
          <figcaption>Illustration with sample numbers. Your page shows your own tests.</figcaption>
        </figure>
      </div>

      <ol className={s.loop}>
        {LOOP.map((x) => (
          <li key={x.n}>
            <span className={s.loopN}>{x.n}</span>
            <div>
              <strong>{x.t}</strong>
              <p>{x.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const COMPARE: [string, boolean, boolean][] = [
  ['Run the McGill tests with your own times', true, true],
  ['Phone stopwatch, balance checks, benchmarks and plan', true, true],
  ['Save every test and see your history', false, true],
  ['Trends and balance checks over time', false, true],
  ['Live coaching animations with every cue', false, true],
  ['Guided session timer with sound cues', false, true],
  ['The Basics: 15-Minute Foundation animated + printable wall chart', true, true],
  ['Every drill pack, and new packs as they ship', false, true],
  ['Printable wall chart and drill guide for every pack', false, true],
];

export function CompareTable(): ReactNode {
  return (
    <div className={s.tableBox}>
      <table className={s.table}>
        <caption className={s.caption}>Community vs. Member</caption>
        <thead>
          <tr><th scope="col">What you get</th><th scope="col">Community<br /><span>free account</span></th><th scope="col">Member<br /><span>$12/mo · $89/yr</span></th></tr>
        </thead>
        <tbody>
          {COMPARE.map(([f, c, m]) => (
            <tr key={f}>
              <th scope="row">{f}</th>
              <td>{c ? <span className={s.yes} aria-label="Included">✓</span> : <span className={s.no} aria-label="Not included">–</span>}</td>
              <td>{m ? <span className={s.yes} aria-label="Included">✓</span> : <span className={s.no} aria-label="Not included">–</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
