import raw from '@site/src/data/strava-monthly.json';

export type Month = {
  month: string; // YYYY-MM
  km: number;
  runs: number;
  longestKm: number;
  pace: string;
  gym: number; // gym + workout sessions
  gymWeight: number; // weight-training sessions only
  phase: string;
  event: string;
};

export const months: Month[] = raw.months as Month[];
export const throughMonth: string = raw.through;

export type PhaseInfo = {
  name: string;
  range: string;
  chart: string; // bar color on the light chart card (CSS value)
  hero: string; // bar color on the dark hero card
  text: string; // label color on dark backgrounds
};

export const PHASES: PhaseInfo[] = [
  {name: 'Peak years', range: '2019', chart: 'var(--ftsd-peak)', hero: '#f6efe3', text: '#9db4d0'},
  {name: 'Building', range: '2020–22', chart: '#8a97a6', hero: '#8a97a6', text: '#b7c2cf'},
  {name: 'Marathon form', range: '2023', chart: 'var(--ftsd-orange)', hero: '#fc4c02', text: '#ff8a4c'},
  {name: 'Injury hits', range: 'Dec 2023', chart: '#b3261e', hero: '#b3261e', text: '#ff8a80'},
  {name: 'Injury years', range: '2024–25', chart: 'var(--ftsd-line-strong)', hero: '#6b6255', text: '#d9cfbf'},
  {name: 'Rebuild', range: '2026', chart: 'var(--ftsd-gold)', hero: '#e9a23b', text: '#e9a23b'},
];

export function phaseInfo(name: string): PhaseInfo {
  return PHASES.find((p) => p.name === name) ?? PHASES[1];
}

export type YearTotal = {
  year: number;
  km: number;
  runs: number;
  gymWeight: number;
  monthsLogged: number;
  phase: string; // most common phase that year
};

export function yearTotals(): YearTotal[] {
  const byYear = new Map<number, Month[]>();
  for (const m of months) {
    const y = Number(m.month.slice(0, 4));
    byYear.set(y, [...(byYear.get(y) ?? []), m]);
  }
  return [...byYear.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, ms]) => {
      const counts = new Map<string, number>();
      ms.forEach((m) => counts.set(m.phase, (counts.get(m.phase) ?? 0) + 1));
      const phase = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return {
        year,
        km: ms.reduce((s, m) => s + m.km, 0),
        runs: ms.reduce((s, m) => s + m.runs, 0),
        gymWeight: ms.reduce((s, m) => s + m.gymWeight, 0),
        monthsLogged: ms.length,
        phase,
      };
    });
}

export const totalKm = months.reduce((s, m) => s + m.km, 0);

export const fmtKm = (n: number): string => Math.round(n).toLocaleString('en-US');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTH_NAMES[Number(m) - 1]} ${y}`;
}

export const STRAVA_URL = 'https://www.strava.com/athletes/15872508';
export const YOUTUBE_URL = 'https://www.youtube.com/@forcedtoslowdown';
export const INSTAGRAM_URL = 'https://www.instagram.com/forcedtoslowdown';
