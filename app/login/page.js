'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PokeBall from '../components/PokeBall';
import Pokemon, { PokemonFx } from '../components/Pokemon';
import PokeToggle from '../components/PokeToggle';
import { GREETINGS, pickFrom } from '../poke-copy';

/** The welcoming committee on the login card. */
const WELCOME_PARTY = ['eevee', 'squirtle', 'charmander', 'togepi'];

/**
 * Where to send someone after they sign in.
 *
 * `next` comes from the query string, so it is attacker-controlled. A bare
 * startsWith('/') check passes "//evil.example" and "/\\evil.example", both of
 * which browsers resolve as protocol-relative URLs to another origin — so a
 * link to this console's own login page could land an authenticated operator
 * somewhere else entirely. Only a single-slash-rooted internal path is allowed.
 */
function safeNext(next) {
  if (typeof next !== 'string') return '/deploy';
  if (!next.startsWith('/')) return '/deploy';
  if (next.startsWith('//') || next.startsWith('/\\')) return '/deploy';
  return next;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  /**
   * If a valid refresh token is still in the jar, trade it for a new pair and
   * go straight through.
   *
   * This is the other half of the middleware deliberately NOT clearing the
   * refresh cookie on redirect: someone whose laptop slept past their access
   * token lands here, and there is no reason to make them retype a password for
   * a session that is still good. A revoked or missing refresh token simply
   * fails and leaves the form where it is.
   */
  useEffect(() => {
    let cancelled = false;
    // An explicit logout must not be undone by the silent re-login below.
    if (searchParams.get('signedout')) return undefined;
    (async () => {
      try {
        const res = await fetch('/api/auth/refresh', { method: 'POST' });
        if (!res.ok || cancelled) return;
        router.replace(safeNext(searchParams.get('next')));
        router.refresh();
      } catch {
        /* no usable refresh token — the password form is the way in */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Which greeting shows.
   *
   * Starts at 0 so the server render and the first client render agree, then
   * moves to a per-visit pick in an effect. Picking during render would be a
   * hydration mismatch on every single load, for a decoration.
   */
  const [greet, setGreet] = useState(0);
  useEffect(() => setGreet(Date.now()), []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    // Read straight from the form rather than from React state. A password
    // manager can fill an input without firing onChange, which leaves the
    // controlled state stale while the field visibly shows a value — the form
    // then posts the wrong credentials and the failure looks like a bad
    // password. Whatever is actually in the fields is what gets sent.
    const formData = new FormData(event.currentTarget);
    const submittedUsername = String(formData.get('username') || '').trim();
    const submittedPassword = String(formData.get('password') || '');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username: submittedUsername,
          password: submittedPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || `Login failed (HTTP ${res.status})`);
        setBusy(false);
        return;
      }

      router.push(safeNext(searchParams.get('next')));
      router.refresh();
    } catch (err) {
      setError(`Login request failed: ${err.message}`);
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-toggle">
        <PokeToggle />
      </div>

      <form className="login-card" onSubmit={submit}>
        <div className="pk-login-mascot pk-zap">
          <Pokemon name="pikachu" size={58} idle />
          <span className="pk-sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className="login-brand">
          <PokeBall size={20} className="brand-ball" />
          UBI Ops
        </div>

        {/* Decoration: the form below says what this is and what it wants. */}
        <div className="pk-greet" aria-hidden="true">
          {pickFrom(GREETINGS, `g:${greet}`)}
        </div>

        <div className="row" style={{ marginBottom: 14 }}>
          <span className="env-badge">
            <span className="env-dot" />
            UAT
          </span>
        </div>

        <div className="pk-party" aria-hidden="true">
          {WELCOME_PARTY.map((who, i) => (
            <span key={who} style={{ '--pk-i': i }}>
              <Pokemon name={who} size={26} idle />
              <PokemonFx name={who} />
            </span>
          ))}
        </div>

        <div className="login-field">
          <label htmlFor="username">username</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="password">password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {/* Disabled only while submitting. Gating this on React state would
            leave the button dead when a password manager fills the fields
            without firing onChange; `required` covers empty submits. */}
        <button
          type="submit"
          className="btn btn-primary btn-ball"
          style={{ width: '100%', marginTop: 4 }}
          disabled={busy}
        >
          {busy ? (
            <>
              <PokeBall size={12} spin /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>

        {error ? <div className="login-error">{error}</div> : null}
      </form>
    </div>
  );
}
