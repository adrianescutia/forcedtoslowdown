import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {useDrills, useMembership, type DrillData, type Membership} from '@site/src/lib/ftsdApi';
import DrillAnimation from '@site/src/components/mcgill/DrillAnimation';
import {can, levelOf, type Level} from '@site/src/lib/access';
import Tracker, {Lock} from '@site/src/components/mcgill/Tracker';
import SessionTimer from '@site/src/components/mcgill/SessionTimer';
import {DRILLS, SAMPLE, TESTS, evaluate} from '@site/src/components/mcgill/data';
import s from '@site/src/components/mcgill/mcgill.module.css';
import useSectionAnchor from '@site/src/components/home/useSectionAnchor';

function Hero({level}: {level: Level}): ReactNode {
  const member = level === 'member';
  const ex = evaluate(SAMPLE);
  return (
    <section aria-labelledby="hero-title" className={s.hero}>
      <div className={clsx(s.wrap, s.heroInner)}>
        <div className={s.heroText}>
          <p className={s.kickerDark}>Free test · Core endurance · 10 minutes a day</p>
          <h1 id="hero-title" className={s.h1}>
            The McGill Big Three.
            <br />
            <span className={s.accent}>A back that lasts.</span>
          </h1>
          <p className={s.heroLead}>
            A strong back is not the same as a back that can hold its position for a whole run. Test your core endurance with three tests, see where the imbalance is, and fix it with three short exercises from Dr. Stuart McGill.
          </p>
          <div className={s.ctaRow}>
            {member ? (
              <>
                <Link className={s.btnPrimary} to="#routine">Start today’s session</Link>
                <Link className={s.btnGhostDark} to="#tracker">Log a new test</Link>
              </>
            ) : level === 'community' ? (
              <>
                <Link className={s.btnPrimary} to="#tracker">Take the free core endurance test</Link>
                <Link className={s.btnGhostDark} to="#unlock">Save and compare your results</Link>
              </>
            ) : (
              <>
                <Link className={s.btnPrimary} to="#tests">Take the free core endurance test</Link>
                <Link className={s.btnGhostDark} to="#unlock">Save and compare your results</Link>
              </>
            )}
          </div>
        </div>
        <aside className={s.heroCard} aria-label="Example balance checks">
          <div className={s.heroCardHead}><span>EXAMPLE RESULT</span><span>3 BALANCE CHECKS</span></div>
          {ex.checks.map((c) => (
            <div key={c.short} className={s.heroCheck}>
              <div><span>{c.short}</span><span className={c.ok ? s.chipOkDark : s.chipBadDark}>{c.ok ? 'Balanced' : 'Imbalance'}</span></div>
              <div className={s.heroMeter}><div style={{width: `${Math.max(4, Math.min(100, c.pct))}%`, background: c.ok ? '#3fb56e' : 'var(--ftsd-orange)'}} /></div>
            </div>
          ))}
          <p>Sample numbers. Take the free test and see yours.</p>
        </aside>
      </div>
    </section>
  );
}

function Why(): ReactNode {
  const items = [
    ['Endurance predicts back trouble better than strength', 'In the original back-extensor test research (Biering-Sørensen, 1984), men who held the test position for less than about 3 minutes were more likely to develop low-back pain in the following year.'],
    ['Deficits outlast the pain', 'Many people who had back pain keep a core endurance deficit long after the pain is gone. Feeling fine doesn’t mean the problem is fixed.'],
    ['Balance matters more than any single number', 'Hitting a benchmark matters less than how your front, sides and back compare. An imbalance tells you exactly what to train.'],
  ];
  return (
    <section id="why" aria-labelledby="why-title" className={clsx(s.wrap, s.section)}>
      <div className={s.head}>
        <p className={s.kicker}>Why core endurance</p>
        <h2 id="why-title" className={s.h2}>Strength isn’t enough for your back</h2>
        <p className={s.lead}>
          The usual question is “how strong is my back?” McGill asks a better one: <strong>how long can your spine stay stable?</strong> Running is thousands of steps where the trunk has to hold its shape. When it tires, the spine starts to move where it shouldn’t, and that is when backs get tweaked.
        </p>
      </div>
      <div className={s.grid3}>
        {items.map(([t, p], i) => (
          <article key={t} className={s.card}>
            <span className={s.bigNum}>{i + 1}</span>
            <h3>{t}</h3>
            <p>{p}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Tests(): ReactNode {
  return (
    <section id="tests" aria-labelledby="tests-title" className={s.band}>
      <div className={clsx(s.wrap, s.section)}>
        <div className={s.head}>
          <p className={s.kicker}>Step 1 · Free for everyone</p>
          <h2 id="tests-title" className={s.h2}>Grab a timer: the three tests</h2>
          <p className={s.lead}>Hold each position as long as you can with good form. The clock stops the moment the position breaks. Rest a minute or two between tests.</p>
        </div>
        <div className={s.testGrid}>
          {TESTS.map((t) => (
            <article key={t.key} className={s.testCard}>
              <div className={s.testImgs}>
                <figure>
                  <img src={t.start.src} alt={t.start.alt} loading="lazy" width={720} height={400} />
                  <figcaption>1 · Start</figcaption>
                </figure>
                <figure>
                  <img src={t.hold.src} alt={t.hold.alt} loading="lazy" width={720} height={400} />
                  <figcaption className={s.capHold}>2 · Hold + time</figcaption>
                </figure>
              </div>
              <div className={s.testBody}>
                <p className={s.mini}>{t.kicker}</p>
                <h3>{t.name}</h3>
                <p>{t.how}</p>
                <p><strong>Start the clock:</strong> {t.go}</p>
                <p><strong>Stop when:</strong> {t.stop}</p>
              </div>
            </article>
          ))}
        </div>
        <p className={s.small}>Do the tests rested, not after a run. Skip any test that causes pain and talk to a professional.</p>
      </div>
    </section>
  );
}

function Brace(): ReactNode {
  const steps = [
    'Press your fingertips into the sides of your abs.',
    'Stiffen the core so your fingers get pushed out to the sides. No big breath, no sucking in.',
    'Keep breathing lightly behind the brace. If the brace switches off when you breathe, that’s the skill to train.',
  ];
  return (
    <section aria-labelledby="brace-title" className={s.dark}>
      <div className={clsx(s.wrap, s.section, s.split)}>
        <div className={s.splitText}>
          <p className={s.kickerDark}>The part most people miss</p>
          <h2 id="brace-title" className={s.h2}>Every rep starts with a light lateral brace</h2>
          <p className={s.leadDark}>The Big Three only work with intent. Without the brace they turn into a lazy stretch. With it, a few 10-second holds are enough to make you sweat.</p>
        </div>
        <ol className={s.braceList}>
          {steps.map((t, i) => (
            <li key={i}><span>{i + 1}</span>{t}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function DrillCard({d, member, drill}: {d: (typeof DRILLS)[number]; member: boolean; drill?: DrillData}): ReactNode {
  return (
    <article className={s.drill}>
      <div className={s.drillMedia}>
        {member && drill ? (
          <DrillAnimation drill={drill} label={d.name} />
        ) : (
          <img src={d.poster} alt={d.alt} className={member ? undefined : s.blurred} loading="lazy" width={960} height={540} />
        )}
        {!member && (
          <div className={s.mediaLock}>
            <span className={s.lockIcon}><Lock /></span>
            <strong>Live coaching animation · members only</strong>
            <Link className={s.btnPrimary} to="#unlock">Unlock the pack</Link>
          </div>
        )}
      </div>
      <div className={s.drillBody}>
        <p className={s.mini}>{d.kicker}</p>
        <h3 className={s.h3Display}>{d.name}</h3>
        <p>{d.why}</p>
        <ol>{d.steps.map((x) => <li key={x}>{x}</li>)}</ol>
        <div className={s.doAvoid}>
          <div className={s.do}><strong>DO:</strong> {d.do}</div>
          <div className={s.avoid}><strong>AVOID:</strong> {d.avoid}</div>
        </div>
        <p className={s.small}><strong>Dose:</strong> {d.dose}</p>
      </div>
    </article>
  );
}

function Routine({videos, session}: {videos: boolean; session: boolean}): ReactNode {
  const drills = useDrills('mcgill-big-three', videos); // paid drill data, animated in the browser
  return (
    <section id="routine" aria-labelledby="routine-title" className={clsx(s.wrap, s.section)}>
      <div className={s.headRow}>
        <div className={s.head}>
          <p className={s.kicker}>Step 3 · The routine</p>
          <h2 id="routine-title" className={s.h2}>The McGill Big Three</h2>
          <p className={s.lead}>Hard 10-second holds in a reverse pyramid: 5 reps, then 3, then 1 (or 10-4-2 when you’re ready), per side where it applies. The goal is stiffness, not exhaustion.</p>
        </div>
        <div className={s.pyramid}><span>5 reps</span><span>3 reps</span><span>1 rep</span></div>
      </div>
      <SessionTimer member={session} />
      <div className={s.stack}>
        {DRILLS.map((d) => <DrillCard key={d.id} d={d} member={videos} drill={drills?.[d.id]} />)}
      </div>
    </section>
  );
}

function Unlock({level}: {level: Level}): ReactNode {
  return (
    <section id="unlock" aria-labelledby="unlock-title" className={s.dark}>
      <div className={clsx(s.wrap, s.section, s.split)}>
        <div className={s.splitText}>
          <h2 id="unlock-title" className={s.h2}>Unlock the McGill Big Three</h2>
          <ul className={s.unlockList}>
            <li><strong>Track your progress:</strong> save every test, see your hold times climb and the imbalances turn green</li>
            <li>A plan that updates with each test, aimed at your weakest link</li>
            <li>Live coaching animations for all three exercises, with every cue</li>
            <li>Guided session timer with sound cues: train without watching the screen</li>
            <li>Printable wall chart and drill guide to pin up where you train</li>
            <li>Included in the full FTSD library, with every new pack</li>
          </ul>
          {level === 'visitor' && (
            <p className={s.leadDark}>
              Not ready to pay? <Link to="/signin?next=/mcgill-big-three%23tracker" className={s.signin}>Create a free account</Link> and test yourself: phone stopwatch, your balance checks and your plan.
            </p>
          )}
        </div>
        <div className={s.priceCard}>
          <span className={s.mono}>FOUNDING MEMBERS · FIRST 100</span>
          <span className={s.price}>$59<span className={s.mono}> / YEAR</span></span>
          <span className={s.mono}>AFTER THE FIRST 100: $89 / YEAR OR $12 / MONTH · VIDEOS + WALL CHART: $19 · WALL CHART ONLY: $5</span>
          <Link className={s.btnPrimary} to="/pricing">Save and compare your results</Link>
          {level === 'visitor' && <Link to="/signin?next=/mcgill-big-three" className={s.signin}>Already a member? Sign in</Link>}
        </div>
      </div>
    </section>
  );
}

function Page({m}: {m: Membership}): ReactNode {
  const level = levelOf(m);
  const member = level === 'member';
  const videos = can(level, 'mcgill-big-three', 'videos');
  const session = can(level, 'mcgill-big-three', 'session');
  // In-page anchors, registered for the build's broken-anchor check.
  ['top', 'why', 'tests', 'tracker', 'routine', 'unlock'].forEach((id) => useSectionAnchor(id)); // eslint-disable-line react-hooks/rules-of-hooks
  return (
    <main id="top" className={s.page}>
      <Hero level={level} />
      <Why />
      <Tests />
      <Tracker membership={m} />
      <Brace />
      <Routine videos={videos} session={session} />
      {!member && <Unlock level={level} />}
      <section aria-label="Safety" className={clsx(s.wrap, s.safety)}>
        <p className={s.small}>
          Not medical advice. If you have back pain that radiates down a leg, numbness, or pain that gets worse with these exercises, stop and see a professional. Based on the work of Dr. Stuart McGill; benchmarks from <a href="https://www.archives-pmr.org/article/S0003-9993(99)90087-4/abstract">McGill, Childs &amp; Liebenson (1999)</a>, healthy young adults.
        </p>
      </section>
    </main>
  );
}

export default function McGillBigThree(): ReactNode {
  const m = useMembership('pack:mcgill-big-three');
  return (
    <Layout
      title="McGill Big Three: core endurance tests, tracker and routine"
      description="Test your core endurance with three tests, find the imbalance with McGill’s ratios, and fix it with the curl-up, side plank and bird dog.">
      <Page m={m} />
    </Layout>
  );
}
