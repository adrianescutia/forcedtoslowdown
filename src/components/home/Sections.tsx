import React, {useState, type ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import SignupForm from '@site/src/components/SignupForm';
import {INSTAGRAM_URL, STRAVA_URL, YOUTUBE_URL, fmtKm, monthLabel, throughMonth, totalKm, yearTotals} from './data';
import styles from './home.module.css';
import useSectionAnchor from './useSectionAnchor';

/* ---------- Stats ---------- */
export function Stats(): ReactNode {
  const years = yearTotals();
  const y = (year: number) => years.find((t) => t.year === year);
  const y2019 = y(2019);
  const y2023 = y(2023);
  const y2024 = y(2024);
  const latest = years[years.length - 1];
  const firstMonth = monthLabel(`${years[0].year}-01`);

  return (
    <section className={clsx(styles.wrap, styles.statsSection)} aria-label="The numbers">
      <div className={styles.stats}>
        {y2019 && (
          <div className={clsx(styles.stat, styles.statInk)}>
            <b>{fmtKm(y2019.km)} KM</b>
            <span>
              2019 · {y2019.runs} runs
              <br />
              Chicago Marathon in 3:21:23
            </span>
          </div>
        )}
        {y2023 && (
          <div className={clsx(styles.stat, styles.statOrange)}>
            <b>{fmtKm(y2023.km)} KM</b>
            <span>
              2023 · back in marathon form
              <br />
              Houston in 3:34
            </span>
          </div>
        )}
        {y2024 && (
          <div className={clsx(styles.stat, styles.statNavy)}>
            <b>{fmtKm(y2024.km)} KM</b>
            <span>
              2024 · {y2024.runs} runs, {y2024.gymWeight} gym sessions
              <br />
              The gym replaced the road
            </span>
          </div>
        )}
        <div className={clsx(styles.stat, styles.statOutline)}>
          <b>{fmtKm(latest.km)} KM</b>
          <span>
            {latest.year} so far · {latest.runs} runs
            <br />
            Longest of the rebuild: 12.75 km
          </span>
        </div>
      </div>
      <p className={styles.meta}>
        <span>
          {fmtKm(totalKm)} KM LOGGED SINCE {firstMonth.toUpperCase()}
        </span>
        <span>DATA THROUGH {monthLabel(throughMonth).toUpperCase()}</span>
        <a href={STRAVA_URL}>SEE THE RUNS ON STRAVA</a>
        <span>Most runs are public · Strava may ask you to log in</span>
      </p>
    </section>
  );
}

/* ---------- Why ---------- */
const STORY_VIDEO = '6hN-cyjePHU';

/**
 * My story on YouTube, as a lightweight facade: just the thumbnail until someone presses play,
 * then the privacy-enhanced player (youtube-nocookie.com). No YouTube script or cookies on load.
 */
function StoryVideo(): ReactNode {
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${STORY_VIDEO}/maxresdefault.jpg`);
  return (
    <figure className={styles.video}>
      <div className={styles.videoFrame}>
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${STORY_VIDEO}?autoplay=1&rel=0&modestbranding=1`}
            title="Forced to Slow Down: my story"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" className={styles.videoPoster} onClick={() => setPlaying(true)} aria-label="Play the video: my story">
            <img
              src={thumb}
              alt=""
              loading="lazy"
              width={1280}
              height={720}
              onError={() => setThumb(`https://i.ytimg.com/vi/${STORY_VIDEO}/hqdefault.jpg`)}
            />
            <span className={styles.videoPlay} aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            <span className={styles.videoBadge}>Watch my story</span>
          </button>
        )}
      </div>
      <figcaption className={styles.videoCaption}>
        From marathons to not finishing a mile, and why I’m starting over slowly.{' '}
        <a href={`https://youtu.be/${STORY_VIDEO}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
      </figcaption>
    </figure>
  );
}

export function Why(): ReactNode {
  useSectionAnchor('why');
  return (
    <section id="why" className={styles.section} aria-labelledby="why-title">
      <div className={clsx(styles.wrap, styles.split)}>
        <div className={styles.splitMain}>
          <p className={styles.kicker}>Why I’m doing this</p>
          <h2 id="why-title" className={styles.h2}>
            At 50, the basics stop being optional.
          </h2>
          <StoryVideo />
          <p>
            For years I trained like they were. More kilometres, another marathon, a faster pace. Balance, mobility,
            the deep muscles that keep a pelvis steady: I skipped them, because they didn’t feel like running.
          </p>
          <p>
            Then the bill came. First a hip, then a hamstring burning like a hot wire, then a single mile I couldn’t
            finish. The X-ray and the MRI said nothing was wrong. Two years of rest, stretching and gym work didn’t fix
            it.
          </p>
          <p>
            What finally did was the boring, basic work: <strong>balance and mobility</strong>. So this is me paying it
            forward. Every drill I use, every number behind it, and why it matters for the way a runner moves. So you
            can find your way back to running, hopefully faster than I did.
          </p>
          <span className={styles.signature}>— Adrian</span>
        </div>
        <aside className={styles.aside} aria-labelledby="familiar-title">
          <h3 id="familiar-title" className={styles.asideTitle}>
            Sound familiar?
          </h3>
          <ol className={styles.asideList}>
            {[
              'Hip pain that shows up a few miles in, then a few steps in.',
              'A hamstring that burns from the glute down to the foot.',
              'Scans that come back clean, and no real answer.',
              'Rest and gym work, and the pain is still there.',
            ].map((text, i) => (
              <li key={text}>
                <b className={styles.num}>0{i + 1}</b>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <p className={styles.note}>That was me, December 2023 to February 2026.</p>
        </aside>
      </div>
    </section>
  );
}

/* ---------- Basics ---------- */
const BASICS = [
  {
    label: '01 · Pelvic control',
    problem: 'when you tire, the pelvis tips forward. The lower back arches and the hamstrings get overstretched.',
    fix: 'hollow-body work hardwires the opposite pattern: ribs down, glutes on, pelvis neutral under load.',
    drill: 'Hollow body hold',
  },
  {
    label: '02 · Hip compression',
    problem: 'sitting all day leaves hip flexors tight and weak, so the lower back helps lift the knee.',
    fix: 'active psoas and lower-ab strength for a cleaner knee drive, without the back compensating.',
    drill: 'Seated pike compressions',
  },
  {
    label: '03 · Hamstrings under tension',
    problem: 'every stride, the hamstring brakes your leg just before the foot lands.',
    fix: 'strength at full length, not passive hanging, is what protects it from strains.',
    drill: 'Jefferson curl',
  },
  {
    label: '04 · Single-leg balance',
    problem: 'running is balancing on one leg, thousands of times per mile.',
    fix: 'train the pelvis to stay locked while opposite arm and leg move, just like your stride.',
    drill: 'Dead bug · Bird-dog with knee drive',
  },
  {
    label: '05 · Upper back',
    problem: 'tired runners slump. The chest closes and breathing gets shallow.',
    fix: 'open the upper back so the spine stacks over the pelvis, taking load off the lower back and hips.',
    drill: 'Puppy pose · Plank to dolphin',
  },
];

export function Basics(): ReactNode {
  useSectionAnchor('basics');
  return (
    <section id="basics" className={clsx(styles.section, styles.darkBand)} aria-labelledby="basics-title">
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.kicker}>Why the exercises matter</p>
          <h2 id="basics-title" className={styles.h2}>
            Every drill answers one running problem
          </h2>
          <p className={styles.sub}>
            Yes, some of them come from handstand training. The control that keeps you stacked upside down is the same
            control that keeps your pelvis neutral at kilometre 15.
          </p>
        </div>
        <div className={styles.grid3}>
          {BASICS.map((b) => (
            <article key={b.label} className={styles.basic}>
              <span className={styles.basicLabel}>{b.label.toUpperCase()}</span>
              <p>
                <b>The problem:</b> {b.problem}
              </p>
              <p>
                <b>The fix:</b> {b.fix}
              </p>
              <span className={styles.drill}>DRILL · {b.drill}</span>
            </article>
          ))}
          <article className={styles.rule}>
            <span className={styles.ruleLabel}>THE RULE</span>
            <span className={styles.ruleTitle}>STOP BEFORE PAIN.</span>
            <p>
              Muscle burn and stretch are fine. Sharp joint pain, a pinch at the front of the hip, or a low-back twinge
              means scale back the range or the hold.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ---------- 15-Minute Foundation ---------- */
const BLOCKS = [
  {label: 'Min 0–4 · Pelvic alignment', drills: [['Hollow body hold', '3 × 15–20 s'], ['Seated pike compressions', '3 × 8 slow reps']]},
  {label: 'Min 4–8 · Hip stability', drills: [['Dead bug with heel taps', '2 × 8 per side'], ['Bird-dog with knee drive', '2 × 6 per side']]},
  {label: 'Min 8–12 · Hamstrings & upper back', drills: [['Jefferson curl', '2 × 4 slow reps'], ['Puppy pose', '2 × 30 s']]},
  {label: 'Min 12–15 · Stacked shoulders', drills: [['High plank to dolphin', '2 × 6'], ['Belly-to-wall hold', '2 × 20–30 s']]},
];

export function Foundation(): ReactNode {
  useSectionAnchor('foundation');
  return (
    <section id="foundation" className={styles.section} aria-labelledby="routine-title">
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.kicker}>Free · The 15-Minute Foundation</p>
          <h2 id="routine-title" className={styles.h2}>
            15 minutes, 2–3 times a week
          </h2>
          <p className={styles.sub}>
            The routine I use on easy-run and cross-training days. Slow and controlled: quality of alignment beats range
            or hold time. <Link to="/guides/15-minute-foundation">Read the full routine</Link>.
          </p>
        </div>
        <div className={styles.blocks}>
          {BLOCKS.map((b) => (
            <div key={b.label} className={styles.block}>
              <span className={styles.blockLabel}>{b.label.toUpperCase()}</span>
              {b.drills.map(([name, dose]) => (
                <p key={name} className={styles.blockDrill}>
                  {name}
                  <span className={styles.dose}>{dose}</span>
                </p>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.ctaBox}>
          <div className={styles.ctaText}>
            <strong>Get the PDF: every drill with setup, cues and the why for runners.</strong>
            <span>Free. Print it or keep it on your phone.</span>
          </div>
          <SignupForm id="foundation-newsletter" className={styles.ctaForm} label="Email address" hideLabel button="Send me the routine" />
        </div>
      </div>
    </section>
  );
}

/* ---------- Story ---------- */
export function Story(): ReactNode {
  useSectionAnchor('story');
  return (
    <section id="story" className={styles.section} aria-labelledby="story-title" style={{borderTop: '1px solid var(--ftsd-line)'}}>
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.kicker}>The story · two episodes</p>
          <h2 id="story-title" className={styles.h2}>
            Twice I was flying. Twice I was forced to slow down.
          </h2>
        </div>
        <div className={styles.episodes}>
          <article className={styles.episode}>
            <div className={styles.episodeTop}>
              <span className={styles.epLabel}>EPISODE 1 · 24 SEPTEMBER 2021</span>
              <h3>
                <Link to="/blog/episode-1-hit-by-a-car">Hit by a car, training for my first half Ironman</Link>
              </h3>
              <p className={styles.epText}>
                A 45 mph street. No broken bones; the officer said I was lucky. I stopped everything until therapy was
                done.
              </p>
              <ul className={styles.epList}>
                <li>
                  <b>OCT 21</b>
                  <span>Stationary rides named “Terapia”</span>
                </li>
                <li>
                  <b>19 OCT 21</b>
                  <span>First run back, titled “from the ashes”</span>
                </li>
              </ul>
            </div>
            <p className={styles.epFoot}>By 2023 I was back in marathon form: 2,394 km, Houston in 3:34.</p>
          </article>
          <article className={styles.episode}>
            <div className={styles.episodeTop}>
              <span className={styles.epLabel}>EPISODE 2 · DECEMBER 2023</span>
              <h3>
                <Link to="/blog/episode-2-the-injury-no-scan-could-find">The injury no scan could find</Link>
              </h3>
              <p className={styles.epText}>
                Left hip, right groin, and a left hamstring burning from glute to foot. I ran only half of the Dallas
                Marathon.
              </p>
              <ul className={styles.epList}>
                <li>
                  <b>TESTS</b>
                  <span>X-ray, MRI and a hip surgeon: nothing found</span>
                </li>
                <li>
                  <b>LOW POINT</b>
                  <span>Couldn’t run 1 mile without pain stopping me</span>
                </li>
              </ul>
            </div>
            <p className={styles.epFoot}>The turn: a physio, balance and mobility work, from 19 February 2026.</p>
          </article>
        </div>
        <figure className={styles.quote}>
          <blockquote>
            “Rehab is individual. What works for one person may not work for another, so experiment until you find what
            works for <em>you</em>.”
          </blockquote>
          <figcaption>MY PRINCIPLE · LEARNED 2024–2026</figcaption>
        </figure>
      </div>
    </section>
  );
}

/* ---------- Milestones ---------- */
const MILES = [
  {
    date: '17 APR 2026',
    km: '8.22 KM',
    label: 'First 8K in 2+ years',
    detail:
      '17 Apr 2026 · 8.22 km, titled “Am I coming back or what!?” My first run of 8 km or more since February 2024, right at the end of the two-month mobility program.',
  },
  {
    date: '23 APR 2026',
    km: '11.71 KM',
    label: 'First 10K+ in 2+ years',
    detail: '23 Apr 2026 · 11.71 km, six days after the 8K. Deliberate: a little more, not a leap.',
  },
  {
    date: '14 JUN 2026',
    km: '12.75 KM',
    label: 'Longest of the rebuild',
    detail:
      '14 Jun 2026 · 12.75 km, the longest run of the rebuild so far. 2026 volume is built on consistency, not hero runs.',
  },
  {
    date: 'NOV 2026',
    km: '~8.2 KM',
    label: 'Steady rhythm',
    detail:
      'Through November 2026 · steady ~8.2 km runs. Not chasing 2019 yet. Holding the distance, staying pain-aware, progressing little by little and safely.',
  },
];

export function Milestones(): ReactNode {
  const [active, setActive] = useState(0);
  return (
    <section className={styles.wrap} style={{paddingBottom: 80}} aria-labelledby="rebuild-title">
      <div className={styles.rebuild}>
        <h2 id="rebuild-title" className={styles.rebuildTitle}>
          2026 rebuild <span>milestones</span>
        </h2>
        <p className={styles.rebuildSub}>
          The first three broke a two-year ceiling. The fourth is different: it’s the rhythm holding.
        </p>
        <div className={styles.miles} role="group" aria-label="Rebuild milestones">
          {MILES.map((m, i) => (
            <button
              key={m.date}
              type="button"
              aria-pressed={i === active}
              className={clsx(styles.mile, i === active && styles.mileOn)}
              onClick={() => setActive(i)}>
              <span className={styles.mileDate}>{m.date}</span>
              <span className={styles.mileKm}>{m.km}</span>
              <span className={styles.mileLabel}>{m.label}</span>
            </button>
          ))}
        </div>
        <p className={styles.mileDetail} aria-live="polite">
          {MILES[active].detail}
        </p>
        <div className={styles.progress} aria-hidden="true">
          <i />
        </div>
        <div className={styles.progressLabels}>
          <span>1 MILE · COULDN’T FINISH (2024–25)</span>
          <span>12.75 KM · LONGEST NOW</span>
          <span>MARATHON · NOT THE TARGET (YET)</span>
        </div>
      </div>
    </section>
  );
}

/* ---------- Pricing ---------- */
export function Pricing(): ReactNode {
  useSectionAnchor('pricing');
  return (
    <section id="pricing" className={clsx(styles.section, styles.band)} aria-labelledby="pace-title">
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.kicker}>Start free · go deeper when you’re ready</p>
          <h2 id="pace-title" className={styles.h2}>
            Pick your pace
          </h2>
        </div>
        <div className={styles.tiers}>
          <div className={styles.tier}>
            <span className={styles.tierLabel}>FREE</span>
            <span className={styles.tierName}>The road back</span>
            <p className={styles.tierDesc}>The story, the data and the drill breakdowns. Free, always.</p>
            <ul className={styles.tierList}>
              <li>Every blog post</li>
              <li>Drill breakdowns on YouTube and Instagram</li>
              <li>The 15-Minute Foundation (PDF)</li>
            </ul>
            <Link className={styles.btnOutline} to="/blog">
              Read the blog
            </Link>
          </div>
          <div className={clsx(styles.tier, styles.tierFeatured)}>
            <span className={styles.tierLabel}>DRILL GUIDES · PDF</span>
            <span className={styles.tierName}>One problem, one guide</span>
            <p className={styles.tierDesc}>
              Pelvic control, hamstrings, balance. Each guide: the drills, the mechanics, how to progress.
            </p>
            <ul className={styles.tierList}>
              <li>Illustrated drill cards</li>
              <li>Progressions, from easy to running-ready</li>
              <li>[PRICE] one-time, per guide</li>
            </ul>
            <Link className={styles.btnSolid} to="/guides">
              Browse the guides
            </Link>
          </div>
          <div className={styles.tier}>
            <span className={styles.tierLabel}>THE LIBRARY · EARLY ACCESS</span>
            <span className={styles.tierName}>Everything, as it grows</span>
            <p className={styles.tierDesc}>
              Every guide, follow-along video sessions, and new drills as I test them on my own comeback.
            </p>
            <ul className={styles.tierList}>
              <li>All drill guides included</li>
              <li>Follow-along video sessions</li>
              <li>[PRICE] / month · founding-member rate</li>
            </ul>
            <Link className={styles.btnOutline} to="#join">
              Join the waitlist
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Blog picks ---------- */
const POSTS = [
  {
    to: '/blog/episode-1-hit-by-a-car',
    label: 'STORY · EPISODE 1',
    color: 'var(--ftsd-gold)',
    title: 'Hit by a car, training for my first half Ironman',
    excerpt: 'No broken bones, a month of therapy rides, and a first run back called “from the ashes.”',
  },
  {
    to: '/blog/episode-2-the-injury-no-scan-could-find',
    label: 'STORY · EPISODE 2',
    color: 'var(--ftsd-orange)',
    title: 'The injury no scan could find',
    excerpt: 'X-ray, MRI, a hip surgeon, and two years of answers that weren’t answers.',
  },
  {
    to: '/blog/why-a-50-year-old-runner-is-training-for-a-handstand',
    label: 'BODY MECHANICS',
    color: 'var(--ftsd-navy)',
    title: 'Why a 50-year-old runner is training for a handstand',
    excerpt: 'Pelvic control, hip compression and balance: what hand-balancing teaches a runner’s hips.',
  },
];

export function BlogPicks(): ReactNode {
  return (
    <section className={styles.section} aria-labelledby="blog-title">
      <div className={styles.wrap}>
        <div className={styles.headRow}>
          <div className={styles.head}>
            <p className={styles.kicker}>From the blog · always free</p>
            <h2 id="blog-title" className={styles.h2}>
              Start here
            </h2>
          </div>
          <Link to="/blog" style={{fontWeight: 700}}>
            All posts
          </Link>
        </div>
        <div className={styles.posts}>
          {POSTS.map((p) => (
            <Link key={p.to} to={p.to} className={styles.post} style={{borderTopColor: p.color}}>
              <span className={styles.postLabel}>{p.label}</span>
              <span className={styles.postTitle}>{p.title}</span>
              <span className={styles.postExcerpt}>{p.excerpt}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Join ---------- */
export function Join(): ReactNode {
  useSectionAnchor('join');
  return (
    <section id="join" className={clsx(styles.section, styles.darkBand)} aria-labelledby="join-title">
      <div className={clsx(styles.wrap, styles.join)}>
        <p className={styles.kicker}>Runners and ex-runners, rebuilding the smart way</p>
        <h2 id="join-title" className={styles.h2}>
          Join the slow-down crew
        </h2>
        <p>
          One email when a new drill drops, plus the free 15-Minute Foundation. No spam, no miracle cures, just the work
          and the data.
        </p>
        <SignupForm id="join-newsletter" tone="dark" center label="Email address" hideLabel button="Join free" />
        <div className={styles.socials}>
          <a href={YOUTUBE_URL}>YouTube · @forcedtoslowdown</a>
          <a href={INSTAGRAM_URL}>Instagram · @forcedtoslowdown</a>
          <a href={STRAVA_URL}>Strava · follow the runs</a>
        </div>
      </div>
    </section>
  );
}
