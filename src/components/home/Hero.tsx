import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import SignupForm from '@site/src/components/SignupForm';
import {fmtKm, monthLabel, phaseInfo, throughMonth, yearTotals} from './data';
import styles from './home.module.css';

function YearChart(): ReactNode {
  const years = yearTotals();
  const W = 440;
  const base = 220;
  const plotH = 190;
  const max = Math.ceil(Math.max(...years.map((y) => y.km)) / 500) * 500;
  const slot = (W - 20) / years.length;
  const barW = Math.min(36, slot * 0.7);
  const aria = years
    .map((y) => `${y.year}: ${fmtKm(y.km)} km${y.monthsLogged < 12 ? ' (partial)' : ''}`)
    .join('; ');

  return (
    <svg viewBox={`0 0 ${W} 256`} className={styles.svg} role="img" aria-label={`Running kilometres per year. ${aria}`}>
      <path d={`M10 ${base} L${W - 10} ${base}`} stroke="#332e26" strokeWidth={1} />
      {years.map((y, i) => {
        const h = Math.max(4, (y.km / max) * plotH);
        const x = 10 + i * slot + (slot - barW) / 2;
        const cx = x + barW / 2;
        const partial = y.monthsLogged < 12;
        return (
          <g key={y.year}>
            <rect x={x} y={base - h} width={barW} height={h} rx={h > 12 ? 5 : 3} fill={phaseInfo(y.phase).hero} />
            <text
              x={cx}
              y={base - h - 8}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize={11}
              fontWeight={600}
              fill="#e4daca">
              {fmtKm(y.km)}
              {partial ? '*' : ''}
            </text>
            <text
              x={cx}
              y={240}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={12}
              fontWeight={600}
              fill="#b8ad9a">
              {y.year}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Hero(): ReactNode {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={clsx(styles.wrap, styles.heroInner)}>
        <div className={styles.heroText}>
          <p className={styles.kicker}>
            <span className={styles.dot} />
            Adrian Escutia Soto · 50 · Plano, Texas · <a href='https://link.escutia.me/strava'>Strava Profile</a>
          </p>
          <h1 id="hero-title" className={styles.h1}>
            Forced to slow down.
            <br />
            <em>Not to stop.</em>
          </h1>
          <p className={styles.heroLede}>
            I ran <a href='https://link.escutia.me/chicago-2019'>Chicago in 3:21</a>. Then I couldn’t run one mile without pain. These are the drills, and the
            body mechanics behind them, that got me back on the road: little by little, and safely.
          </p>
          <SignupForm
            id="hero-newsletter"
            tone="dark"
            label="Get the free 15-Minute Foundation routine (PDF)"
            button="Send it to me"
            hint="One email when a new drill drops. Unsubscribe anytime."
          />
        </div>
        <div className={styles.heroAside}>
          <div className={styles.chartCard}>
            <div className={styles.chartHead}>
              <span>KM PER YEAR</span>
              <span>SOURCE · STRAVA</span>
            </div>
            <YearChart />
            <span className={styles.chartFoot}>
              *partial year, through {monthLabel(throughMonth)} · two peaks, a cliff, and a small line climbing again
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
