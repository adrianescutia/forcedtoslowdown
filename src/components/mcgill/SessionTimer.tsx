import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {Lock} from './Tracker';
import s from './mcgill.module.css';

/**
 * Today's session: a round/series timer and counter for the Big Three.
 * Pyramid 5-3-1 or 10-4-2. Each round runs curl-up → side plank R/L → bird dog R/L,
 * 10 s holds with short relaxes, then a rest before the next (smaller) round.
 */
type Pyramid = '5-3-1' | '10-4-2';
type Phase = 'ready' | 'hold' | 'relax' | 'rest' | 'done';
type Step = {phase: Phase; secs: number; exercise: string; side?: string; round: number; rounds: number; rep: number; reps: number; hold: number};

const PYRAMIDS: Record<Pyramid, number[]> = {'5-3-1': [5, 3, 1], '10-4-2': [10, 4, 2]};
const HOLD = 10;
const RELAX = 5;
const READY = 5;
const REST = 30;
const BLOCKS: {exercise: string; side?: string}[] = [
  {exercise: 'McGill curl-up'},
  {exercise: 'Side plank', side: 'right side down'},
  {exercise: 'Side plank', side: 'left side down'},
  {exercise: 'Bird dog', side: 'right arm + left leg'},
  {exercise: 'Bird dog', side: 'left arm + right leg'},
];

function buildSteps(p: Pyramid): Step[] {
  const rounds = PYRAMIDS[p];
  const steps: Step[] = [];
  let hold = 0;
  rounds.forEach((reps, ri) => {
    BLOCKS.forEach((b) => {
      steps.push({phase: 'ready', secs: READY, ...b, round: ri + 1, rounds: rounds.length, rep: 0, reps, hold});
      for (let r = 1; r <= reps; r++) {
        hold++;
        steps.push({phase: 'hold', secs: HOLD, ...b, round: ri + 1, rounds: rounds.length, rep: r, reps, hold});
        if (r < reps) steps.push({phase: 'relax', secs: RELAX, ...b, round: ri + 1, rounds: rounds.length, rep: r, reps, hold});
      }
    });
    if (ri < rounds.length - 1) steps.push({phase: 'rest', secs: REST, exercise: 'Rest', round: ri + 1, rounds: rounds.length, rep: 0, reps, hold});
  });
  steps.push({phase: 'done', secs: 0, exercise: 'Done', round: rounds.length, rounds: rounds.length, rep: 0, reps: 0, hold});
  return steps;
}

const LABEL: Record<Phase, string> = {ready: 'Get set', hold: 'Hold · brace', relax: 'Relax', rest: 'Rest', done: 'Session done'};

function beep(freq: number, ms: number) {
  try {
    const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.15;
    o.connect(g).connect(ctx.destination);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, ms);
  } catch {
    /* no audio: fine */
  }
}

export default function SessionTimer({member}: {member: boolean}): ReactNode {
  const [pyramid, setPyramid] = useState<Pyramid>('5-3-1');
  const steps = useMemo(() => buildSteps(pyramid), [pyramid]);
  const totalHolds = steps[steps.length - 1].hold;
  const totalSecs = steps.reduce((a, x) => a + x.secs, 0);
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(steps[0].secs * 1000); // ms left in the current step
  const endAt = useRef(0);
  const wake = useRef<{release: () => Promise<void>} | null>(null);
  const step = steps[i];

  function reset(p: Pyramid = pyramid) {
    setRunning(false);
    setI(0);
    setLeft(buildSteps(p)[0].secs * 1000);
  }

  // Tick: advance when the step's time is up.
  useEffect(() => {
    if (!running) return;
    endAt.current = Date.now() + left;
    const id = setInterval(() => {
      const ms = endAt.current - Date.now();
      if (ms > 0) return setLeft(ms);
      setI((k) => {
        const n = Math.min(k + 1, steps.length - 1);
        const next = steps[n];
        if (next.phase === 'hold') {
          beep(880, 180);
          navigator.vibrate?.(120);
        } else if (next.phase !== 'done') beep(520, 120);
        else {
          beep(660, 400);
          setRunning(false);
        }
        endAt.current = Date.now() + next.secs * 1000;
        setLeft(next.secs * 1000);
        return n;
      });
    }, 100);
    return () => clearInterval(id);
  }, [running, steps]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the phone screen on while the session runs.
  useEffect(() => {
    const nav = navigator as Navigator & {wakeLock?: {request: (t: 'screen') => Promise<{release: () => Promise<void>}>}};
    if (running && nav.wakeLock) nav.wakeLock.request('screen').then((w) => (wake.current = w), () => undefined);
    if (!running && wake.current) {
      wake.current.release().catch(() => undefined);
      wake.current = null;
    }
  }, [running]);

  const secs = Math.ceil(left / 1000);
  const done = step.phase === 'done';
  const holdsDone = step.phase === 'hold' ? step.hold - 1 : step.hold;
  const pct = (holdsDone / totalHolds) * 100;
  const disabled = !member;

  return (
    <div className={clsx(s.session, !member && s.sessionLocked)} aria-labelledby="session-title">
      <div className={s.sessionHead}>
        <div>
          <p className={s.kickerDark}>Today’s session</p>
          <h3 id="session-title" className={s.h3Display}>Round timer + counter</h3>
        </div>
        <div role="group" aria-label="Pyramid" className={s.segmentDark}>
          {(Object.keys(PYRAMIDS) as Pyramid[]).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={pyramid === p}
              disabled={disabled || running}
              className={clsx(s.segBtnDark, pyramid === p && s.segOnDark)}
              onClick={() => {
                setPyramid(p);
                reset(p);
              }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className={clsx(s.sessionStage, s[`ph_${step.phase}`])}>
        <div className={s.sessionMeta}>
          <span>ROUND {step.round} / {step.rounds}{step.reps ? ` · ${step.reps} REPS` : ''}</span>
          <span>HOLD {Math.min(totalHolds, holdsDone + (step.phase === 'hold' ? 1 : 0))} / {totalHolds}</span>
        </div>
        <p className={s.sessionPhase}>{LABEL[step.phase]}</p>
        <p className={s.sessionClock} role="timer" aria-live="off">{done ? '✓' : secs}</p>
        <p className={s.sessionWhat}>
          {done ? `${totalHolds} holds in the bank. Nice work.` : step.phase === 'rest' ? `Next: round ${step.round + 1}` : step.exercise}
          {!done && step.side && <span> · {step.side}</span>}
        </p>
        {step.phase !== 'rest' && !done && step.reps > 0 && (
          <div className={s.repDots} aria-label={`Rep ${step.rep || 1} of ${step.reps}`}>
            {Array.from({length: step.reps}, (_, k) => (
              <i key={k} className={k < step.rep - (step.phase === 'hold' ? 1 : 0) ? s.dotDone : k === step.rep - 1 && step.phase === 'hold' ? s.dotNow : undefined} />
            ))}
          </div>
        )}
        <div className={s.sessionBar}><div style={{width: `${pct}%`}} /></div>
      </div>

      <div className={s.sessionControls}>
        {done ? (
          <button type="button" className={s.btnPrimary} onClick={() => reset()}>Start again</button>
        ) : (
          <button type="button" className={s.btnPrimary} disabled={disabled} onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : i === 0 ? `Start ${pyramid}` : 'Resume'}
          </button>
        )}
        <button
          type="button"
          className={s.btnGhostDark}
          disabled={disabled || done}
          onClick={() => {
            const n = Math.min(i + 1, steps.length - 1);
            setI(n);
            setLeft(steps[n].secs * 1000);
            endAt.current = Date.now() + steps[n].secs * 1000;
          }}>
          Skip
        </button>
        <button type="button" className={s.btnGhostDark} disabled={disabled} onClick={() => reset()}>Reset</button>
        <span className={s.sessionInfo}>{totalHolds} holds · about {Math.round(totalSecs / 60)} min</span>
      </div>

      {!member && (
        <div className={s.sessionLock}>
          <span className={s.lockIcon}><Lock /></span>
          <strong>The session timer is for members.</strong>
          <Link className={s.btnPrimary} to="#unlock">Unlock the pack</Link>
        </div>
      )}
    </div>
  );
}
