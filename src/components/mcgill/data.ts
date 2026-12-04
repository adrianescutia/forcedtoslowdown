import type {CoreTest} from '@site/src/lib/ftsdApi';

export type TestKey = 'ext' | 'flex' | 'right' | 'left';
export type Sex = 'men' | 'women';

/** Mean hold times (s), healthy young adults — McGill, Childs & Liebenson (1999). */
export const NORMS: Record<Sex, Record<TestKey, number>> = {
  men: {flex: 136, ext: 161, right: 95, left: 99},
  women: {flex: 134, ext: 185, right: 75, left: 78},
};

/** Visitors see this read-only example. */
export const SAMPLE: Record<TestKey, number> = {ext: 120, flex: 150, right: 70, left: 82};

const img = (n: string) => `/img/mcgill/${n}.png`;

export const TESTS: {
  key: TestKey;
  kicker: string;
  name: string;
  field: string;
  how: string;
  go: string;
  stop: string;
  start: {src: string; alt: string};
  hold: {src: string; alt: string};
}[] = [
  {
    key: 'ext',
    kicker: 'Back extensors',
    name: 'Sorensen hold',
    field: 'Back extension (Sorensen) hold',
    how: 'Hips at the edge of a Roman chair or bench, feet held down, upper body hanging forward.',
    go: 'lift the trunk flat, parallel to the floor, arms crossed on the chest.',
    stop: 'your trunk drops below horizontal.',
    start: {src: img('sorensen-start'), alt: 'Start: Brasa face down on a bench, hips at the edge, trunk hanging toward the floor'},
    hold: {src: img('sorensen-hold'), alt: 'Hold: trunk lifted flat and parallel to the floor, arms crossed'},
  },
  {
    key: 'flex',
    kicker: 'Front of the core',
    name: 'Flexion hold (60°)',
    field: 'Flexion (60° sit-back) hold',
    how: 'Sit with knees bent and feet anchored under something heavy, arms crossed on the chest.',
    go: 'lean back to about 60° from the floor and hold.',
    stop: 'you fall back more than a few centimetres.',
    start: {src: img('flexion-start'), alt: 'Start: Brasa sitting upright, knees bent, arms crossed'},
    hold: {src: img('flexion-hold'), alt: 'Hold: leaning back to about 60 degrees from the floor'},
  },
  {
    key: 'right',
    kicker: 'Sides · right',
    name: 'Side plank, right',
    field: 'Side plank, right side down',
    how: 'Lie on your right side, elbow under the shoulder, top foot in front of the bottom foot, free hand on the opposite shoulder.',
    go: 'lift the hips into one straight line.',
    stop: 'the hips drop.',
    start: {src: img('side-right-start'), alt: 'Start: lying on the right side, hips on the floor'},
    hold: {src: img('side-right-hold'), alt: 'Hold: hips lifted, body in one straight line'},
  },
  {
    key: 'left',
    kicker: 'Sides · left',
    name: 'Side plank, left',
    field: 'Side plank, left side down',
    how: 'Same setup on the left side, after a minute or two of rest.',
    go: 'lift the hips into one straight line.',
    stop: 'the hips drop.',
    start: {src: img('side-left-start'), alt: 'Start: lying on the left side, hips on the floor'},
    hold: {src: img('side-left-hold'), alt: 'Hold: hips lifted on the left side, body in one straight line'},
  },
];

export type Check = {name: string; short: string; valueText: string; target: string; ok: boolean; pct: number; meaning: string};

export function evaluate(x: Record<TestKey, number>) {
  const sideAvg = (x.right + x.left) / 2;
  const diff = Math.abs(x.right - x.left) / Math.max(1, x.right, x.left);
  const fe = x.flex / Math.max(1, x.ext);
  const se = sideAvg / Math.max(1, x.ext);
  const weakSide = x.right < x.left ? 'right' : 'left';
  const checks: Check[] = [
    {
      name: 'Side plank: right vs. left',
      short: 'Side plank R vs. L',
      valueText: `${(diff * 100).toFixed(0)}% difference`,
      target: '5% or less',
      ok: diff <= 0.05,
      pct: (diff / 0.1) * 100, // threshold sits at 50%
      meaning: diff <= 0.05 ? 'Both sides hold about the same.' : `Your ${weakSide} side gives out first: it needs extra side-plank work.`,
    },
    {
      name: 'Flexion vs. back extension',
      short: 'Flexion : extension',
      valueText: fe.toFixed(2),
      target: 'below 1.00',
      ok: fe < 1,
      pct: (fe / 2) * 100,
      meaning: fe < 1 ? 'Your back extensors outlast your abs, as they should.' : 'Your abs outlast your back extensors: the back muscles are not pulling their weight.',
    },
    {
      name: 'Side plank vs. back extension',
      short: 'Side : extension',
      valueText: se.toFixed(2),
      target: '0.75 or less',
      ok: se <= 0.75,
      pct: (se / 1.5) * 100,
      meaning: se <= 0.75 ? 'Sides and back are in proportion.' : 'Your sides outlast your back extensors: back endurance is lagging.',
    },
  ];
  return {checks, fails: checks.filter((c) => !c.ok).length, weakSide, okFe: fe < 1, okSe: se <= 0.75, okDiff: diff <= 0.05};
}

export function planFor(x: Record<TestKey, number>): {title: string; text: string}[] {
  const e = evaluate(x);
  if (e.fails === 0) {
    return [
      {title: 'Maintain', text: 'Big Three 3–4 times a week, 3–4 reps per exercise as maintenance.'},
      {title: 'Progress', text: 'Longer holds or harder versions once 10-second holds feel easy.'},
      {title: 'Retest', text: 'Every 6–8 weeks to keep the balance.'},
    ];
  }
  const plan: {title: string; text: string}[] = [];
  if (!e.okFe || !e.okSe) plan.push({title: 'Back extensors first', text: 'Extra bird-dog reps per side and longer holds. Keep curl-ups at the base dose.'});
  if (!e.okDiff) plan.push({title: 'Even out the sides', text: `One extra side-plank set on your ${e.weakSide} side until the gap is under 5%.`});
  plan.push({title: 'Base routine daily', text: 'Reverse pyramid 5-3-1 of 10-second holds, lateral brace on every rep.'});
  plan.push({title: 'Retest in 4 weeks', text: 'Log the four times again and compare the checks.'});
  return plan;
}

export const DRILLS = [
  {
    id: 'mcgill-curl-up',
    name: 'McGill curl-up',
    kicker: '1 · Front of the core',
    poster: img('poster-curl-up'),
    alt: 'Brasa lying on his back, one knee bent, lifting head and shoulders slightly as one block',
    why: 'Trains the abs to brace while the low back keeps its natural curve: no crunching.',
    steps: ['Lie on your back, one knee bent, the other leg straight.', 'Hands under the low back to keep its slight arch.', 'Brace, then lift head and shoulders just off the floor, pivoting from the upper chest.', 'Hold 10 s breathing lightly, then lower.'],
    do: 'Lift as if your head rests on a scale that should read zero.',
    avoid: 'Crunching forward or pulling on the neck.',
    dose: '5-3-1 × 10 s holds. Switch the bent leg halfway.',
  },
  {
    id: 'mcgill-side-plank',
    name: 'Side plank',
    kicker: '2 · Sides of the core',
    poster: img('poster-side-plank'),
    alt: 'Brasa in a side plank seen from the front, on one forearm, body in one straight line',
    why: 'Works one side of the trunk at a time: the muscles that keep your pelvis level on every stride.',
    steps: ['Elbow under the shoulder, one foot in front of the other (or stacked).', 'Brace and pop the hips up into one straight line.', 'Drive the hips forward; feel the down-side core working.', 'Hold 10 s, lower slowly, switch sides.'],
    do: 'Drive the hips forward to switch on lats and glutes.',
    avoid: 'Simply lifting up with no tension.',
    dose: '5-3-1 × 10 s per side. Easier: from the knees.',
  },
  {
    id: 'mcgill-bird-dog',
    name: 'Bird dog',
    kicker: '3 · Back + whole body',
    poster: img('poster-bird-dog'),
    alt: 'Brasa on hands and knees reaching one leg back and the opposite arm forward',
    why: 'Back extensors and glutes work while the spine stays still: the same opposite arm–leg pattern as running.',
    steps: ['On all fours, push the floor away.', 'Brace. Lift hand and knee without the back moving.', 'Reach out, make a fist, foot just an inch or two off the floor.', 'Hold 10 s breathing, stay tight all the way back in.'],
    do: 'Drive fist and heel in opposite directions.',
    avoid: 'Casually swinging the limbs or lifting the leg too high.',
    dose: '5-3-1 × 10 s per diagonal.',
  },
];

export function fmtDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
}

export function asValues(t: CoreTest): Record<TestKey, number> {
  return {ext: t.ext, flex: t.flex, right: t.right, left: t.left};
}
