/**
 * Sound + voice cues for the session timer, so a runner on the floor can follow
 * the rounds without looking at the screen.
 *
 * Each phase has its own tone (and vibration on phones), then a short spoken cue:
 *   get set  → two short low beeps          + "Get set. Side plank, right side down. 5 reps."
 *   hold     → rising bright tone           + "Rep 2. Hold, brace."  ("Last rep…" on the last one)
 *   relax    → soft falling tone            + "Relax."
 *   rest     → two slow descending notes    + "Rest. Next round, 3 reps."
 *   done     → four-note chime              + "Session done…"
 *   tick     → short click on the last 3 seconds of get set and hold
 *
 * Browsers only allow audio after a tap: call unlock() from the Start button.
 */

let ctx: AudioContext | null = null;

export function unlock(): void {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
  // iOS Safari only speaks after a first utterance inside a tap.
  if ('speechSynthesis' in window && !window.speechSynthesis.speaking) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  }
}

function tone(from: number, to: number, dur: number, at = 0, type: OscillatorType = 'sine', peak = 0.2): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export type Cue = 'ready' | 'hold' | 'relax' | 'rest' | 'done' | 'tick';

const TONES: Record<Cue, () => void> = {
  ready: () => {
    tone(392, 392, 0.12, 0, 'triangle', 0.22);
    tone(392, 392, 0.12, 0.2, 'triangle', 0.22);
  },
  hold: () => tone(523, 1047, 0.5, 0, 'triangle', 0.28),
  relax: () => tone(659, 330, 0.6, 0, 'sine', 0.18),
  rest: () => {
    tone(440, 440, 0.35, 0, 'sine', 0.2);
    tone(330, 330, 0.55, 0.4, 'sine', 0.2);
  },
  done: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, i * 0.18, 'triangle', 0.22)),
  tick: () => tone(1200, 1200, 0.05, 0, 'square', 0.07),
};

const BUZZ: Record<Cue, number | number[]> = {
  ready: [60, 80, 60],
  hold: 250,
  relax: 60,
  rest: [300, 120, 300],
  done: [200, 100, 200, 100, 400],
  tick: 15,
};

export type AudioPrefs = {beeps: boolean; voice: boolean};

export function play(cue: Cue, prefs: AudioPrefs, words?: string): void {
  if (prefs.beeps) TONES[cue]();
  if (typeof navigator !== 'undefined' && cue !== 'tick') navigator.vibrate?.(BUZZ[cue]);
  if (prefs.voice && words) setTimeout(() => say(words), prefs.beeps ? 450 : 0);
}

export function say(words: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(words);
  u.lang = 'en-US';
  u.rate = 1.05;
  window.speechSynthesis.speak(u);
}

export function hush(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

const KEY = 'ftsd.session.audio';
export function loadPrefs(): AudioPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v.beeps === 'boolean' && typeof v.voice === 'boolean') return v;
  } catch {
    /* storage blocked: defaults */
  }
  return {beeps: true, voice: true};
}
export function savePrefs(p: AudioPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
