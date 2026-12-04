import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {Lock} from './Tracker';
import {hush, loadPrefs, play, savePrefs, unlock, type AudioPrefs, type Cue} from './sessionAudio';
import s from './mcgill.module.css';

/**
 * Today's session: a round/series timer and counter for the Big Three.
 * Pyramid 5-3-1 or 10-4-2. Each round runs curl-up → side plank R/L → bird dog R/L,
 * 10 s holds with short relaxes, then a rest before the next (smaller) round.
 */
type Pyramid = '5-3-1' | '10-4-2';
type Phase = 'ready' | 'hold' | 'relax' | 'rest' | 'done';
type Step = {phase: Phase; secs: number; exercise: string; side?: string; round: number; rounds: number; rep: number; reps: number; hold: number; nextReps?: number};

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
    if (ri < rounds.length - 1) steps.push({phase: 'rest', secs: REST, exercise: 'Rest', round: ri + 1, rounds: rounds.length, rep: 0, reps, hold, nextReps: rounds[ri + 1]});
  });
  steps.push({phase: 'done', secs: 0, exercise: 'Done', round: rounds.length, rounds: rounds.length, rep: 0, reps: 0, hold});
  return steps;
}

const LABEL: Record<Phase, string> = {ready: 'Get set', hold: 'Hold · brace', relax: 'Relax', rest: 'Rest', done: 'Session done'};

/** What the voice says when a step starts. */
function words(st: Step, totalHolds: number): string {
  switch (st.phase) {
    case 'ready':
      return `Get set. ${st.exercise}${st.side ? ', ' + st.side : ''}. ${st.reps} ${st.reps === 1 ? 'rep' : 'reps'}.`;
    case 'hold':
      return st.reps > 1 && st.rep === st.reps ? 'Last rep. Hold, brace.' : `${st.reps > 1 ? `Rep ${st.rep}. ` : ''}Hold, brace.`;
    case 'relax':
      return 'Relax.';
    case 'rest':
      return `Rest, ${REST} seconds. Next round, ${st.nextReps} ${st.nextReps === 1 ? 'rep' : 'reps'}.`;
    case 'done':
      return `Session done. ${totalHolds} holds. Great work.`;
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
  const stepRef = useRef<Step>(steps[0]);
  const wake = useRef<{release: () => Promise<void>} | null>(null);
  const step = steps[i];
  const [prefs, setPrefs] = useState<AudioPrefs>({beeps: true, voice: true});
  const prefsRef = useRef(prefs);
  const lastTick = useRef(-1);
  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    prefsRef.current = p;
  }, []);
  function togglePref(k: keyof AudioPrefs) {
    const p = {...prefsRef.current, [k]: !prefsRef.current[k]};
    prefsRef.current = p;
    setPrefs(p);
    savePrefs(p);
  }
  function cue(st: Step) {
    lastTick.current = -1;
    play(st.phase as Cue, prefsRef.current, words(st, totalHolds));
  }

  function reset(p: Pyramid = pyramid) {
    hush();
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
      if (ms > 0) {
        // 3-2-1 clicks before a hold starts and before it ends
        const sec = Math.ceil(ms / 1000);
        const ph = stepRef.current.phase;
        if ((ph === 'ready' || ph === 'hold') && sec <= 3 && sec !== lastTick.current) {
          lastTick.current = sec;
          if (prefsRef.current.beeps) play('tick', prefsRef.current);
        }
        return setLeft(ms);
      }
      setI((k) => {
        const n = Math.min(k + 1, steps.length - 1);
        const next = steps[n];
        cue(next);
        if (next.phase === 'done') setRunning(false);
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

  stepRef.current = step;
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
          <button
            type="button"
            className={s.btnPrimary}
            disabled={disabled}
            onClick={() => {
              if (running) {
                hush();
                setRunning(false);
                return;
              }
              unlock();
              if (i === 0 && left === steps[0].secs * 1000) cue(steps[0]);
              setRunning(true);
            }}>
            {running ? 'Pause' : i === 0 ? `Start ${pyramid}` : 'Resume'}
          </button>
        )}
        <button
          type="button"
          className={s.btnGhostDark}
          disabled={disabled || done}
          onClick={() => {
            const n = Math.min(i + 1, steps.length - 1);
            if (running) cue(steps[n]);
            setI(n);
            setLeft(steps[n].secs * 1000);
            endAt.current = Date.now() + steps[n].secs * 1000;
          }}>
          Skip
        </button>
        <button type="button" className={s.btnGhostDark} disabled={disabled} onClick={() => reset()}>Reset</button>
        <span className={s.sessionInfo}>{totalHolds} holds · about {Math.round(totalSecs / 60)} min</span>
      </div>
      <div className={s.soundRow} role="group" aria-label="Sound">
        <button type="button" aria-pressed={prefs.voice} disabled={disabled} className={clsx(s.soundBtn, prefs.voice && s.soundOn)} onClick={() => togglePref('voice')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" /><path d="M19 11a7 7 0 0 1-14 0M12 18v3" /></svg>
          Voice {prefs.voice ? 'on' : 'off'}
        </button>
        <button type="button" aria-pressed={prefs.beeps} disabled={disabled} className={clsx(s.soundBtn, prefs.beeps && s.soundOn)} onClick={() => togglePref('beeps')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
          Beeps {prefs.beeps ? 'on' : 'off'}
        </button>
        <button
          type="button"
          disabled={disabled}
          className={s.soundBtn}
          onClick={() => {
            unlock();
            play('hold', prefsRef.current, 'Hold, brace. This is how the cues sound.');
          }}>
          Test sound
        </button>
        <span className={s.sessionInfo}>Get set: 2 low beeps · Hold: rising tone · Relax: falling tone · clicks on the last 3 s</span>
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
