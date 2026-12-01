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
 *
 * ── The switch animation ──────────────────────────────────────────────────
 *
 * The attribute is flipped part-way through PokeSwitch's wipe rather than on
 * the click, so the band is already covering the window when the console
 * changes underneath it. Flipping on the click instead makes the whole screen
 * change colour a beat before the animation that is supposed to be causing it,
 * which reads as a bug rather than as a transition.
 *
 * The timers are the part worth being careful with: navigating away mid-wipe
 * would otherwise leave a setTimeout holding a setState on an unmounted
 * component, and — worse — could drop the write that persists the choice.
 */

import { useEffect, useRef, useState } from 'react';
import PokeBall from './PokeBall';
import PokeSwitch from './PokeSwitch';

const STORAGE_KEY = 'ubi-ops-poke';

/** When the band covers the window, and when it has finished leaving. */
const FLIP_AT_MS = 360;
const DONE_AT_MS = 1300;

export default function PokeToggle() {
  // Starts as null so the first paint matches the server's markup; the real
  // value is read from the document on mount, where the inline script in
  // layout.js has already applied it.
  const [on, setOn] = useState(null);

  /** The in-flight switch animation, or null. Keyed so each one replays. */
  const [swap, setSwap] = useState(null);

  const timers = useRef([]);

  useEffect(() => {
    setOn(document.documentElement.getAttribute('data-poke') !== 'off');
  }, []);

  // Anything still pending when this unmounts is applied immediately rather
  // than dropped: a half-finished toggle that loses the user's choice is a
  // worse outcome than a transition that does not get to finish.
  useEffect(() => {
    const pending = timers;
    return () => {
      pending.current.forEach(({ id, fn, essential }) => {
        clearTimeout(id);
        if (essential) fn();
      });
      pending.current = [];
    };
  }, []);

  function later(fn, ms, essential = false) {
    const id = setTimeout(() => {
      timers.current = timers.current.filter((t) => t.id !== id);
      fn();
    }, ms);
    timers.current.push({ id, fn, essential });
  }

  function apply(next) {
    document.documentElement.setAttribute('data-poke', next ? 'on' : 'off');
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      /* private window, blocked storage — the theme still switches for now */
    }
  }

  function toggle() {
    const next = !on;
    setOn(next);

    // Someone who has asked the operating system for less motion is not asking
    // for a one-second stampede, however much fun it is.
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      apply(next);
      return;
    }

    setSwap({ id: Date.now(), on: next });
    later(() => apply(next), FLIP_AT_MS, true);
    later(() => setSwap(null), DONE_AT_MS);
  }

  return (
    <>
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

      {swap ? <PokeSwitch key={swap.id} turningOn={swap.on} /> : null}
    </>
  );
}
