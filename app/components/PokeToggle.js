'use client';

/**
 * PokeToggle — turns the Poké mode skin on and off.
 *
 * The theme is a `data-poke` attribute on <html>, so switching it is one
 * attribute write and no re-render of anything below. The choice is per browser
 * rather than per account: it is a preference about decoration, and storing it
 * server-side would mean a migration and a round trip for something that must
 * never be able to fail.
 *
 * Why a toggle exists at all: this console is where someone deletes an
 * applicant row at the end of a long day. Anyone who wants the animation gone
 * should be able to remove it in one click rather than ask for a build.
 */

import { useEffect, useState } from 'react';
import PokeBall from './PokeBall';

const STORAGE_KEY = 'ubi-ops-poke';

export default function PokeToggle() {
  // Starts as null so the first paint matches the server's markup; the real
  // value is read from the document on mount, where the inline script in
  // layout.js has already applied it.
  const [on, setOn] = useState(null);

  useEffect(() => {
    setOn(document.documentElement.getAttribute('data-poke') !== 'off');
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    document.documentElement.setAttribute('data-poke', next ? 'on' : 'off');
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      /* private window, blocked storage — the theme still switches for now */
    }
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm poke-toggle"
      onClick={toggle}
      aria-pressed={on === null ? undefined : on}
      title={on === false ? 'Turn Poké mode on' : 'Turn Poké mode off — plain console'}
    >
      <PokeBall size={11} />
      Poké mode
    </button>
  );
}
