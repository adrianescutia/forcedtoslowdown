import {useEffect, useRef, useState, type ReactNode} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import type {DrillData} from '@site/src/lib/ftsdApi';
import s from './mcgill.module.css';

type Player = {play: () => void; pause: () => void; isPlaying: () => boolean; destroy: () => void};
type Frame = {phase: {label: string}; cue: string};
type BrasaApi = {
  mount: (el: HTMLElement, drill: DrillData, opts: {autoplay?: boolean; onFrame?: (f: Frame) => void}) => Player;
  renderDrillFrame: (drill: DrillData, seconds: number, opts?: Record<string, unknown>) => {svg: string};
};
declare global {
  interface Window {
    Brasa?: BrasaApi;
  }
}

/** Loads the public Brasa engine (static/js/brasa.js) once per page. */
let loading: Promise<BrasaApi> | null = null;
export function loadBrasa(src: string): Promise<BrasaApi> {
  if (window.Brasa) return Promise.resolve(window.Brasa);
  loading ??= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => (window.Brasa ? resolve(window.Brasa) : reject(new Error('brasa')));
    el.onerror = () => {
      loading = null;
      reject(new Error('brasa'));
    };
    document.head.appendChild(el);
  });
  return loading;
}

/**
 * A drill animated live in the browser from its data. Plays while on screen (paused for
 * reduced motion until tapped); tap to pause or play. Shows the current phase and cue.
 */
export default function DrillAnimation({drill, label}: {drill: DrillData; label: string}): ReactNode {
  const src = useBaseUrl('/js/brasa.js');
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const userPaused = useRef(false);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let io: IntersectionObserver | undefined;
    let alive = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    userPaused.current = reduced;
    loadBrasa(src).then(
      (B) => {
        if (!alive || !stage.current) return;
        let lastLabel = '';
        const p = B.mount(stage.current, drill, {
          autoplay: false,
          onFrame: (f) => {
            if (f.phase.label !== lastLabel) {
              lastLabel = f.phase.label;
              setFrame({phase: f.phase, cue: f.cue});
            }
          },
        });
        player.current = p;
        io = new IntersectionObserver(([e]) => {
          if (e?.isIntersecting && !userPaused.current) p.play();
          else p.pause();
          setPlaying(p.isPlaying());
        });
        io.observe(stage.current);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
      io?.disconnect();
      player.current?.destroy();
      player.current = null;
    };
  }, [drill, src]);

  function toggle() {
    const p = player.current;
    if (!p) return;
    if (p.isPlaying()) {
      userPaused.current = true;
      p.pause();
    } else {
      userPaused.current = false;
      p.play();
    }
    setPlaying(p.isPlaying());
  }

  if (failed) return <p className={s.animFail}>The animation couldn’t load. Reload the page to try again.</p>;
  return (
    <button type="button" className={s.anim} onClick={toggle} aria-label={`${label} animation: ${playing ? 'pause' : 'play'}`}>
      <div ref={stage} className={s.animStage} aria-hidden="true" />
      {frame && (
        <span className={s.animCaption}>
          <strong>{frame.phase.label}</strong>
          {frame.cue && <span> · {frame.cue}</span>}
        </span>
      )}
      {!playing && player.current && <span className={s.animPlay} aria-hidden="true">▶</span>}
    </button>
  );
}
