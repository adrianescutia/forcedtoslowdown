import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import s from './mcgill.module.css';

/** Big call-to-action from the guide to the McGill Big Three page. */
export default function GuideCTA(): ReactNode {
  return (
    <div className={s.guideCta}>
      <p className={s.kickerDark}>Everything in one place</p>
      <p className={s.guideCtaTitle}>Tests, tracker and coaching videos</p>
      <ul>
        <li>Step-by-step test images: start position and the hold to time</li>
        <li>Phone stopwatch and McGill’s balance checks, with your progress over time</li>
        <li>Today’s session: round timer and counter, 5-3-1 or 10-4-2</li>
        <li>Animated coaching videos for the curl-up, side plank and bird dog</li>
        <li>A printable wall chart of the routine</li>
      </ul>
      <Link className={s.guideCtaBtn} to="/mcgill-big-three">
        Open the McGill Big Three
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </Link>
    </div>
  );
}
