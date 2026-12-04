/**
 * Who gets what inside a pack (OpenSpec: community-access).
 *
 *   visitor   – anyone, not signed in: reads everything public on the page
 *   community – signed in with a free account (they shared their email): the pack's give-aways
 *   member    – paid: the library, or this pack (pack:<id>)
 *
 * Each pack lists its features and the lowest level that unlocks each one. Add a pack here and
 * gate its page with `can(level, pack, feature)`.
 */
import type {Membership} from './ftsdApi';

export type Level = 'visitor' | 'community' | 'member';
const RANK: Record<Level, number> = {visitor: 0, community: 1, member: 2};

export const PACK_ACCESS = {
  'mcgill-big-three': {
    /** The three tests with your own times: phone stopwatch, balance checks, benchmarks, plan. Not saved. */
    'test:run': 'community',
    /** Saving tests to your history. */
    'test:save': 'member',
    /** Progress table and trend. */
    progress: 'member',
    /** Coaching animations (2D/3D). */
    videos: 'member',
    /** Today's session round timer with sound cues. */
    session: 'member',
  },
} as const satisfies Record<string, Record<string, Level>>;

export type PackId = keyof typeof PACK_ACCESS;
export type FeatureOf<P extends PackId> = keyof (typeof PACK_ACCESS)[P];

export function levelOf(m: Membership): Level {
  return m.status === 'member' ? 'member' : m.status === 'community' ? 'community' : 'visitor';
}

export function can<P extends PackId>(level: Level, pack: P, feature: FeatureOf<P>): boolean {
  const need = PACK_ACCESS[pack][feature] as Level;
  return RANK[level] >= RANK[need];
}
