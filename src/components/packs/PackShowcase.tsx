import {useEffect, useRef, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {COMMUNITY_PACKS, holds, listDownloads, useApiBase, useMe, usePack, type DrillData, type PackFiles} from '@site/src/lib/ftsdApi';
import DrillAnimation, {loadBrasa} from '@site/src/components/mcgill/DrillAnimation';
import s from './packs.module.css';

/**
 * The drills of a pack, inside its guide. One pattern for every pack:
 * - visitors: the guide's text only, plus an invitation to create a free account;
 * - community (free account): community packs animated; paid packs as one still picture per drill,
 *   with the way to unlock them (membership, the pack, or just its wall chart);
 * - members and pack owners: every drill animated, plus the printable wall chart.
 */
export default function PackShowcase({pack, name, path}: {pack: string; name: string; path: string}): ReactNode {
  const base = useApiBase();
  const me = useMe();
  const signedIn = me.status === 'ready' && me.me.signedIn;
  const free = COMMUNITY_PACKS.includes(pack);
  const full = me.status === 'ready' && holds(me.me, `pack:${pack}`);
  const data = usePack(pack, !signedIn ? null : full ? 'full' : 'preview');
  const [pdf, setPdf] = useState<PackFiles | null>(null);
  useEffect(() => {
    if (!signedIn || !base) return;
    listDownloads(base).then((r) => setPdf(r.prints?.find((p) => p.pack === pack) ?? null), () => setPdf(null));
  }, [signedIn, base, pack]);
  const next = encodeURIComponent(`${path}#drills`);

  if (me.status === 'loading') return <div id="drills" className={s.box} aria-busy="true" />;

  if (!signedIn) {
    return (
      <section id="drills" className={s.box} aria-labelledby="drills-title">
        <div className={s.offer}>
          <p className={s.kicker}>{free ? 'Free with a community account' : 'See the drills with a free account'}</p>
          <h2 id="drills-title" className={s.title}>{free ? 'See every drill move, and print the wall chart' : `See each ${name} drill`}</h2>
          <p className={s.text}>
            {free
              ? 'Every drill below animated live with its cues, plus a printable one-page wall chart and drill guide to pin up where you train. Just your email; no card.'
              : 'A free account shows you the key position of every drill in this pack. Members get every drill animated live with its cues, the printable wall chart, and every new pack. Just your email to start; no card.'}
          </p>
          <div className={s.row}>
            <Link className={s.btn} to={`/signin?next=${next}`}>Create a free account</Link>
            <Link className={s.ghost} to={`/signin?next=${next}`}>I have an account</Link>
          </div>
        </div>
      </section>
    );
  }

  const files = pdf?.files ?? [];
  const pick = (paper: string) => files.find((f) => f.name.endsWith(`-${paper}.pdf`));
  const letter = pick('letter');
  const a4 = pick('a4');
  const drills = data ? data.pack.drills.map((id) => [id, data.drills[id]] as const).filter((x): x is readonly [string, DrillData] => !!x[1]) : null;
  return (
    <section id="drills" className={s.member} aria-labelledby="drills-title">
      <div className={s.head}>
        <div>
          <p className={s.kicker}>{full ? (free ? `${name} · free for the community` : `${name} · yours`) : `${name} · preview`}</p>
          <h2 id="drills-title" className={s.title}>{full ? 'The drills, animated' : 'The key position of each drill'}</h2>
          <p className={s.text}>{full ? 'Tap a drill to pause it. The caption shows the phase and the cue.' : 'The moment each drill works hardest. Unlock the pack to see every drill move, with its cues.'}</p>
        </div>
        {(letter || a4) && (
          <div className={s.print}>
            <strong>Printable wall chart + guide</strong>
            <div className={s.row}>
              {letter && <a className={s.btn} href={letter.url} download={letter.name}>Download PDF (Letter)</a>}
              {a4 && <a className={s.ghostInk} href={a4.url} download={a4.name}>A4</a>}
            </div>
          </div>
        )}
      </div>
      {drills ? (
        <div className={s.grid}>
          {drills.map(([id, d]) => {
            const label = (d.title ?? id).split(':')[0]!;
            return (
              <figure key={id} className={s.tile}>
                <div className={s.stage}>{full ? <DrillAnimation drill={d} label={label} /> : <DrillStill drill={d} label={label} />}</div>
                <figcaption>
                  {label}
                  {!full && d.phases[0]?.cue && <span className={s.cue}>{d.phases[0].label}: {d.phases[0].cue}</span>}
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <p className={s.text}>Loading the drills…</p>
      )}
      {!full && (
        <div className={s.unlock}>
          <div>
            <strong className={s.unlockTitle}>Unlock {name}</strong>
            <p className={s.text}>Every drill animated live with its cues, the printable wall chart and drill guide. Members also get the tracker, the session timer and every new pack.</p>
          </div>
          <div className={s.row}>
            <Link className={s.btn} to="/pricing">Become a member · from $59/yr</Link>
            <Link className={s.ghostInk} to="/pricing#packs">Buy this pack · $19</Link>
            {!letter && !a4 && <Link className={s.link} to="/pricing#packs">Or just the wall chart · $5</Link>}
          </div>
        </div>
      )}
    </section>
  );
}

/** One still frame of a (preview) drill, drawn with the public Brasa engine. */
function DrillStill({drill, label}: {drill: DrillData; label: string}): ReactNode {
  const src = useBaseUrl('/js/brasa.js');
  const el = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadBrasa(src).then(
      (B) => {
        if (alive && el.current) el.current.innerHTML = B.renderDrillFrame(drill, 0).svg;
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [drill, src]);
  if (failed) return <p className={s.fail}>The picture couldn’t load. Reload the page to try again.</p>;
  return <div ref={el} className={s.still} role="img" aria-label={`${label}: key position`} />;
}
