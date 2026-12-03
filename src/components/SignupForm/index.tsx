import React, {useId, useState, type FormEvent, type ReactNode} from 'react';
import clsx from 'clsx';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {submitHubspotForm} from '@site/src/marketing/hubspotForm';
import styles from './styles.module.css';

type Props = {
  id: string;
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
 * docusaurus.config.ts, or uses HubSpot collected forms when no endpoint is set.
 */
export default function SignupForm({
  id,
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
  const inputId = useId();
  const [message, setMessage] = useState('');

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!action) {
      setMessage(submitHubspotForm(e));
    }
  };

  return (
    <form
      id={id}
      className={clsx(styles.form, tone === 'dark' && styles.dark, center && styles.center, className)}
      action={action || '#'}
      method="post"
      onSubmit={onSubmit}>
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : styles.label}>
        {label}
      </label>
      <div className={styles.row}>
        <input
          id={inputId}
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
        {message || hint}
      </p>
    </form>
  );
}
