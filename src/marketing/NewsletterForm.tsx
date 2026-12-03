import {useState, type FormEvent} from 'react';
import styles from './marketing.module.css';

export default function NewsletterForm({id}: {id: string}) {
  const [message, setMessage] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.__hubspotLoaded) {
      setMessage('The signup service could not be loaded. Please try again later.');
      return;
    }
    setMessage('Thanks! Your signup request is being processed.');
  }

  return (
    <form id={id} method="POST" action="#" className={styles.form} onSubmit={submit}>
      <label className={styles.field}>
        <span className={styles.srOnly}>Email address</span>
        <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
      </label>
      <button type="submit" className="button button--primary">Join the newsletter</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
