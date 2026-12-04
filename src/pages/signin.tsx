import {useEffect, useState, type FormEvent, type ReactNode} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {ApiError, safeNext, sendCode, sendLink, useApiBase, useMe, verifyCode} from '@site/src/lib/ftsdApi';
import s from '@site/src/components/account/account.module.css';

type Step = 'email' | 'code' | 'link-sent';

function message(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 429) return 'Too many emails for this address. Try again in 15 minutes.';
    if (e.status === 502) return 'We couldn’t send the email. Please try again in a minute.';
    if (/OTP|INVALID|EXPIRED|ATTEMPTS/i.test(e.code ?? '') || e.status === 400 || e.status === 401 || e.status === 403)
      return 'That code didn’t work. Check it, or send a new one.';
  }
  return 'Something went wrong. Check your connection and try again.';
}

export default function SignIn(): ReactNode {
  const base = useApiBase();
  const me = useMe();
  const [next, setNext] = useState('/account');
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setNext(safeNext(q.get('next')));
    if (q.get('error')) setError('That sign-in link has expired or was already used. Send a new code below.');
  }, []);
  // Already signed in → straight on.
  useEffect(() => {
    if (me.status === 'ready' && me.me.signedIn) window.location.replace(next);
  }, [me, next]);

  async function run(fn: () => Promise<unknown>, then: () => void) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      then();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  // Both buttons submit the email form (so HubSpot's collected forms see the sign-up).
  const onEmail = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const method = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (method === 'link') onLink();
    else void run(() => sendCode(base, email.trim()), () => setStep('code'));
  };
  const onCode = (e: FormEvent) => {
    e.preventDefault();
    void run(() => verifyCode(base, email.trim(), code.trim()), () => window.location.assign(next));
  };
  const onLink = () => {
    const origin = window.location.origin;
    void run(() => sendLink(base, email.trim(), origin + next, `${origin}/signin?error=link&next=${encodeURIComponent(next)}`), () => setStep('link-sent'));
  };

  return (
    <Layout title="Sign in" description="Sign in to Forced to Slow Down with a code sent to your email." noFooter={false}>
      <main className={s.page}>
        <div className={`${s.wrap} ${s.narrow}`}>
          <div className={s.head}>
            <p className={s.kicker}>Members</p>
            <h1 className={s.h1}>Sign in</h1>
            <p className={s.lead}>No password. We email you a 6-digit code.</p>
          </div>

          {!base && <p className={s.err}>Sign-in isn’t available in this build.</p>}
          {error && <p className={s.err} role="alert">{error}</p>}

          {step === 'email' && (
            <form className={s.form} onSubmit={onEmail} name="ftsd-signup" method="post">
              <label className={s.label} htmlFor="email">Email</label>
              <input id="email" name="email" className={s.input} type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className={`${s.btn} ${s.full}`} type="submit" name="method" value="code" disabled={busy || !base}>{busy ? 'Sending…' : 'Email me a code'}</button>
              <button className={s.linkBtn} type="submit" name="method" value="link" disabled={busy || !base}>Email me a sign-in link instead</button>
              <p className={s.small}>
                By continuing you create a free account, accept the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>, and join the FTSD newsletter. Unsubscribe anytime from any email.
              </p>
            </form>
          )}

          {step === 'code' && (
            <form className={s.form} onSubmit={onCode}>
              <p className={s.ok}>We sent a code to <strong>{email}</strong>. It works for 10 minutes.</p>
              <label className={s.label} htmlFor="code">6-digit code</label>
              <input id="code" className={`${s.input} ${s.code}`} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              <button className={`${s.btn} ${s.full}`} type="submit" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Sign in'}</button>
              <div className={s.row}>
                <button className={s.linkBtn} type="button" disabled={busy} onClick={() => run(() => sendCode(base, email.trim()), () => setCode(''))}>Send a new code</button>
                <button className={s.linkBtn} type="button" disabled={busy} onClick={() => { setStep('email'); setCode(''); setError(null); }}>Use another email</button>
              </div>
            </form>
          )}

          {step === 'link-sent' && (
            <div className={s.form}>
              <p className={s.ok}>Check <strong>{email}</strong> for a sign-in link. It works for 15 minutes.</p>
              <p className={s.small}>Open it on this device and in this browser, so you end up signed in here.</p>
              <button className={s.linkBtn} type="button" onClick={() => setStep('email')}>Use a code instead</button>
            </div>
          )}

          <p className={s.small}>
            New here? Signing in creates your free community account: run the McGill tests on your phone and get your own results. See <Link to="/pricing">plans</Link>.
          </p>
        </div>
      </main>
    </Layout>
  );
}
