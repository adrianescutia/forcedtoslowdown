#!/usr/bin/env node
/**
 * Converts the monthly Strava export (data/strava-monthly.csv) plus the key
 * moments in data/events.json into src/data/strava-monthly.json, which the
 * homepage charts and stats read.
 *
 * Usage: npm run data
 *
 * CSV columns: month,year,running_km,running_activities,running_hours,
 * avg_run_km,longest_run_km,avg_pace_min_km,gym_sessions_weight_training,
 * gym_and_workout_sessions,phase,event
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const csvPath = join(root, 'data', 'strava-monthly.csv');
const eventsPath = join(root, 'data', 'events.json');
const outPath = join(root, 'src', 'data', 'strava-monthly.json');

function parseLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const lines = readFileSync(csvPath, 'utf8').split(/\r?\n/).filter((l) => l.trim());
const header = parseLine(lines[0]);
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`Missing column "${name}" in ${csvPath}`);
  return i;
};
const events = JSON.parse(readFileSync(eventsPath, 'utf8'));
const num = (v) => (v === '' || v == null ? 0 : Number(v));
// Rounding in the export can produce "4:60"; normalise it to "5:00".
const pace = (v) => {
  const m = /^(\d+):(\d{2})$/.exec(v || '');
  if (!m) return v || '';
  const min = Number(m[1]);
  const sec = Number(m[2]);
  return sec >= 60 ? `${min + 1}:${String(sec - 60).padStart(2, '0')}` : v;
};

const months = lines.slice(1).map((line) => {
  const c = parseLine(line);
  const month = c[col('month')];
  return {
    month,
    km: num(c[col('running_km')]),
    runs: num(c[col('running_activities')]),
    longestKm: num(c[col('longest_run_km')]),
    pace: pace(c[col('avg_pace_min_km')]),
    gym: num(c[col('gym_and_workout_sessions')]),
    gymWeight: num(c[col('gym_sessions_weight_training')]),
    // "Injury years - gym instead of running" -> "Injury years"
    phase: c[col('phase')].split(' - ')[0].trim(),
    event: events[month] ?? c[col('event')] ?? '',
  };
});

const out = {
  source: 'Strava',
  through: months[months.length - 1].month,
  months,
};

writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log(`Wrote ${months.length} months (through ${out.through}) to ${outPath}`);
