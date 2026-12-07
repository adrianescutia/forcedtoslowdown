import React, {useState, type ReactNode} from 'react';
import clsx from 'clsx';
import {PHASES, months, monthLabel, phaseInfo} from './data';
import styles from './home.module.css';
import useSectionAnchor from './useSectionAnchor';

type Metric = 'km' | 'gym';

const X0 = 48;
const PLOT_W = 1080;
const BASE = 290;
const PLOT_H = 270;

const MOMENTS: [string, string][] = [
  ['2019-10', 'Chicago 3:21'],
  ['2021-09', 'Hit by a car'],
  ['2023-01', 'Houston 3:34'],
  ['2023-12', 'Dallas'],
  ['2024-05', 'Gym, no running'],
  ['2026-02', 'The turn'],
  ['2026-04', 'First 8K back'],
];

const indexOf = (ym: string): number => Math.max(0, months.findIndex((m) => m.month === ym));

export default function Evolution(): ReactNode {
  useSectionAnchor('evolution');
  const [sel, setSel] = useState<number>(indexOf('2019-10'));
  const [metric, setMetric] = useState<Metric>('km');

  const isKm = metric === 'km';
  const max = isKm
    ? Math.ceil(Math.max(...months.map((m) => m.km)) / 100) * 100
    : Math.ceil(Math.max(...months.map((m) => m.gym)) / 5) * 5;
  const scale = PLOT_H / max;
  const slot = PLOT_W / months.length;
  const value = (i: number) => (isKm ? months[i].km : months[i].gym);
  const gridStep = isKm ? 100 : 5;
  const grid = Array.from({length: max / gridStep}, (_, i) => (i + 1) * gridStep);
  const firstYear = Number(months[0].month.slice(0, 4));
  const lastYear = Number(months[months.length - 1].month.slice(0, 4));
  const years = Array.from({length: lastYear - firstYear + 1}, (_, i) => firstYear + i);
  const yearStart = (y: number) => Math.max(0, months.findIndex((m) => m.month.startsWith(String(y))));

  const d = months[sel];
  const phase = phaseInfo(d.phase);
  const moments: [number, string][] = [
    ...MOMENTS.map(([ym, label]): [number, string] => [indexOf(ym), label]),
    [months.length - 1, 'Now'],
  ];
  const selX = X0 + sel * slot + slot / 2;

  return (
    <section id="evolution" className={clsx(styles.section, styles.band)} aria-labelledby="evo-title">
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.kicker}>Every month since {firstYear} · Strava</p>
          <h2 id="evo-title" className={styles.h2}>
            The evolution, month by month
          </h2>
          <p className={styles.sub}>
            {months.length} months of real data. Watch the running disappear in 2024 while the gym sessions pile
            up, and then the small, steady line of 2026.
          </p>
        </div>

        <div className={styles.card}>
          <div className={styles.toolbar}>
            <div className={styles.toggle} role="group" aria-label="Chart metric">
              <button
                type="button"
                aria-pressed={isKm}
                className={clsx(styles.toggleBtn, isKm && styles.toggleOn)}
                onClick={() => setMetric('km')}>
                Running km
              </button>
              <button
                type="button"
                aria-pressed={!isKm}
                className={clsx(styles.toggleBtn, !isKm && styles.toggleOn)}
                onClick={() => setMetric('gym')}>
                Gym &amp; workout sessions
              </button>
            </div>
            <span className={styles.chartNote}>
              {isKm ? 'Running km per month' : 'Gym and workout sessions per month'} · source: Strava
            </span>
          </div>

          <svg
            viewBox="0 0 1140 330"
            className={styles.svg}
            role="img"
            aria-label={
              isKm
                ? 'Monthly running kilometres: high from 2019 to 2023, near zero in 2024 and 2025, a small steady climb in 2026.'
                : 'Monthly gym and workout sessions: rare until 2024, then up to 23 a month while running stopped.'
            }>
            {grid.map((g) => {
              const y = BASE - g * scale;
              return (
                <g key={g}>
                  <path d={`M${X0} ${y} L${X0 + PLOT_W} ${y}`} className={styles.gridLine} strokeDasharray="3 4" />
                  <text x={40} y={y + 4} textAnchor="end" className={styles.axisText}>
                    {g}
                  </text>
                </g>
              );
            })}
            <path d={`M${X0} ${BASE} L${X0 + PLOT_W} ${BASE}`} className={styles.gridLine} />
            {years.slice(1).map((y) => {
              const x = X0 + yearStart(y) * slot;
              return <path key={y} d={`M${x} 20 L${x} ${BASE}`} className={styles.gridLine} />;
            })}
            <path d={`M${selX} 14 L${selX} ${BASE}`} className={styles.selLine} strokeWidth={1.5} strokeDasharray="4 4" />
            {months.map((m, i) => {
              const v = value(i);
              const h = v > 0 ? Math.max(2, v * scale) : 0;
              return (
                <rect
                  key={m.month}
                  x={X0 + i * slot + (slot - 8) / 2}
                  y={BASE - h}
                  width={8}
                  height={h}
                  rx={2}
                  style={{fill: phaseInfo(m.phase).chart}}
                  opacity={i === sel ? 1 : 0.8}
                />
              );
            })}
            {months.map((m, i) =>
              m.event ? (
                <circle
                  key={`e-${m.month}`}
                  cx={X0 + i * slot + slot / 2}
                  cy={BASE - value(i) * scale - 12}
                  r={4.5}
                  strokeWidth={2}
                  className={styles.mark}
                />
              ) : null,
            )}
            {years.map((y) => (
              <text key={y} x={X0 + (yearStart(y) + 6) * slot} y={314} textAnchor="middle" className={styles.yearText}>
                {y}
              </text>
            ))}
          </svg>

          <div>
            <label htmlFor="month-range" className={styles.rangeLabel}>
              SCRUB THROUGH THE MONTHS
            </label>
            <input
              id="month-range"
              className={styles.range}
              type="range"
              min={0}
              max={months.length - 1}
              step={1}
              value={sel}
              aria-valuetext={monthLabel(d.month)}
              onChange={(e) => setSel(Number(e.target.value))}
            />
          </div>

          <div className={styles.moments}>
            {moments.map(([i, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={i === sel}
                className={clsx(styles.moment, i === sel && styles.momentOn)}
                onClick={() => setSel(i)}>
                {label}
              </button>
            ))}
          </div>

          <div className={styles.detail} aria-live="polite">
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>MONTH</span>
              <span className={styles.detailValue}>{monthLabel(d.month)}</span>
              <span className={styles.detailSub} style={{color: phase.text, fontWeight: 600}}>
                {d.phase}
              </span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>RUNNING</span>
              <span className={styles.detailValue}>{d.km.toFixed(1)} KM</span>
              <span className={styles.detailSub}>{d.runs} runs</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>LONGEST RUN</span>
              <span className={styles.detailValue}>{d.longestKm.toFixed(1)} KM</span>
              {d.pace ? <span className={styles.detailSub}>avg pace {d.pace}/km</span> : null}
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>GYM &amp; WORKOUTS</span>
              <span className={styles.detailValue}>{d.gym}</span>
              <span className={styles.detailSub}>sessions</span>
            </div>
            <p className={styles.detailEvent}>{d.event || ' '}</p>
          </div>

          <div className={styles.legend}>
            {PHASES.map((p) => (
              <span key={p.name} className={styles.legendItem}>
                <span className={styles.swatch} style={{background: p.chart}} />
                {p.name} · {p.range}
              </span>
            ))}
            <span className={styles.legendItem}>
              <span className={styles.swatchMark} />
              Key moment
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
