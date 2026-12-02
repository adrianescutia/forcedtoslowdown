import React, {useId, useState, type FormEvent, type ReactNode} from 'react';
import clsx from 'clsx';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from './styles.module.css';

type Props = {
  label: string;
  button: string;
  hint?: string;
  tone?: 'dark' | 'light';
  hideLabel?: boolean;
  center?: boolean;
  className?: string;
};

/**
 * Email sign-up. Posts to `customFields.newsletterAction` in
 * docusaurus.config.ts; until that is set, it shows a "coming soon" note.
 */
export default function SignupForm({
  label,
  button,
  hint,
  tone = 'light',
  hideLabel = false,
  center = false,
  className,
}: Props): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const action = (siteConfig.customFields?.newsletterAction as string) || '';
  const id = useId();
  const [pending, setPending] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!action) {
      e.preventDefault();
      setPending(true);
    }
  };

  return (
    <form
      className={clsx(styles.form, tone === 'dark' && styles.dark, center && styles.center, className)}
      action={action || undefined}
      method="post"
      onSubmit={onSubmit}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : styles.label}>
        {label}
      </label>
      <div className={styles.row}>
        <input
          id={id}
          className={styles.input}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <button type="submit" className={styles.button}>
          {button}
        </button>
      </div>
      <p className={styles.hint} role="status">
        {pending
          ? 'Thanks! Sign-ups open very soon. Follow @forcedtoslowdown in the meantime.'
          : hint}
      </p>
    </form>
  );
}
