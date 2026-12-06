import {useEffect, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {listDownloads, useApiBase, useDrills, useMe, type PackFiles} from '@site/src/lib/ftsdApi';
import DrillAnimation from '@site/src/components/mcgill/DrillAnimation';
import s from './basics.module.css';

/**
 * The Basics: the 15-Minute Foundation animated, plus its printable wall chart. Free for the
 * community (any signed-in account); visitors see the offer and a sign-up button.
 */
export default function BasicsPack(): ReactNode {
  const base = useApiBase();
  const me = useMe();
  const chart = useBaseUrl('/img/the-basics-wall-chart.png');
  const signedIn = me.status === 'ready' && me.me.signedIn;
  const drills = useDrills('the-basics', signedIn);
  const [pdf, setPdf] = useState<PackFiles | null>(null);
  useEffect(() => {
    if (!signedIn || !base) return;
    listDownloads(base).then((r) => setPdf(r.prints?.find((p) => p.pack === 'the-basics') ?? null), () => setPdf(null));
  }, [signedIn, base]);

  if (me.status === 'loading') return <div id="basics" className={s.box} aria-busy="true" />;

  if (!signedIn) {
    return (
      <section id="basics" className={s.box} aria-labelledby="basics-title">
        <div className={s.offer}>
          <p className={s.kicker}>Free with a community account</p>
          <h2 id="basics-title" className={s.title}>See all eight drills move, and print the wall chart</h2>
          <p className={s.text}>Every drill below animated live with its cues, plus a printable one-page wall chart and drill guide to pin up where you train. Just your email; no card.</p>
          <div className={s.row}>
            <Link className={s.btn} to="/signin?next=/15-minute-foundation%23basics">Create a free account</Link>
            <Link className={s.ghost} to="/signin?next=/15-minute-foundation%23basics">I have an account</Link>
          </div>
        </div>
        <img className={s.preview} src={chart} alt="The Basics wall chart: eight drills with pictures, doses and cues on one page" width={600} height={776} loading="lazy" />
      </section>
    );
  }

  const files = pdf?.files ?? [];
  const pick = (paper: string) => files.find((f) => f.name.endsWith(`-${paper}.pdf`));
  const letter = pick('letter');
  const a4 = pick('a4');
  return (
    <section id="basics" className={s.member} aria-labelledby="basics-title">
      <div className={s.head}>
        <div>
          <p className={s.kicker}>The Basics · free for the community</p>
          <h2 id="basics-title" className={s.title}>The routine, animated</h2>
          <p className={s.text}>Tap a drill to pause it. The caption shows the phase and the cue.</p>
        </div>
        {(letter || a4) && (
          <div className={s.print}>
            <strong>Printable wall chart + guide</strong>
            <div className={s.row}>
              {letter && <a className={s.btn} href={letter.url} download={letter.name}>Download PDF (Letter)</a>}
              {a4 && <a className={s.ghost} href={a4.url} download={a4.name}>A4</a>}
            </div>
          </div>
        )}
      </div>
      {drills ? (
        <div className={s.grid}>
          {Object.entries(drills).map(([id, d]) => (
            <figure key={id} className={s.tile}>
              <div className={s.stage}><DrillAnimation drill={d} label={d.title ?? id} /></div>
              <figcaption>{d.title ?? id}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className={s.text}>Loading the drills…</p>
      )}
    </section>
  );
}
