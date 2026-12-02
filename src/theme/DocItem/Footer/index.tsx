/**
 * Swizzled (wrapped) DocItem/Footer: adds the safety rule and disclaimer to
 * the end of every guide, then the original doc footer.
 */
import React, {type ReactNode} from 'react';
import Footer from '@theme-original/DocItem/Footer';
import type FooterType from '@theme/DocItem/Footer';
import type {WrapperProps} from '@docusaurus/types';
import styles from './styles.module.css';

type Props = WrapperProps<typeof FooterType>;

export default function FooterWrapper(props: Props): ReactNode {
  return (
    <>
      <aside className={styles.note} aria-label="Safety note">
        <strong>Stop before pain.</strong> Muscle burn and stretch are fine; sharp joint pain, a pinch at the front of the
        hip or a low-back twinge means scale back. This is what worked for me, not medical advice. If you’re injured,
        see a qualified professional first.
      </aside>
      <Footer {...props} />
    </>
  );
}
