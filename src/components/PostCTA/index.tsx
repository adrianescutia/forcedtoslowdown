import React, {type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import SignupForm from '@site/src/components/SignupForm';
import styles from './styles.module.css';

/** Call to action shown under every blog post (via the swizzled BlogPostItem/Footer). */
export default function PostCTA(): ReactNode {
  return (
    <aside className={styles.box} aria-labelledby="post-cta-title">
      <span className={styles.kicker}>FREE · THE 15-MINUTE FOUNDATION</span>
      <h2 id="post-cta-title" className={styles.title}>
        Start with the basics I skipped for years
      </h2>
      <p className={styles.text}>
        Eight drills, 15 minutes, 2–3 times a week. Pelvic control, hip stability, hamstrings and upper back, each with
        the why for runners. <Link to="/guides/15-minute-foundation">Read it online</Link> or get the PDF.
      </p>
      <SignupForm id="blog-newsletter" label="Email address" hideLabel button="Send me the routine" />
    </aside>
  );
}
