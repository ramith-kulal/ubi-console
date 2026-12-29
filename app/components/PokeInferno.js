'use client';

/**
 * PokeInferno — the fire-breathing moment, and the embers that live under it.
 *
 * WHY IT IS HERE AND NOT EVERYWHERE
 *
 * This fires on the Bypass screen, when a change is applied that ENABLES a
 * bypass — the direction that switches a check off. The screen already says
 * so in words ("Enable 2 bypasses & restart", in red), and this is the same
 * sentence in the other register: you are about to play with fire, and the
 * backend is going down and coming back up. Tying it to the enabling case
 * rather than every apply is what keeps it meaningful instead of noise.
 *
 * Two exports, because they are two different jobs:
 *
 *   PokeEmberfall  ambient. Mounted for as long as the screen is open, drifts
 *                  embers up the whole page at low opacity. Scenery.
 *   PokeInferno    the event. A Charizard crosses the entire viewport, breathes
 *                  a stream of fire, the screen washes orange, and the embers
 *                  blast upward. ~3.2s, then it removes itself.
 *
 * Everything here is pointer-events: none and aria-hidden. It covers the whole
 * page including the Apply button that triggered it, so without that the user
 * would be locked out of their own screen for three seconds — and a screen
 * reader would narrate a dragon.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Pokemon from './Pokemon';

/**
 * Ember lanes, fixed rather than random.
 *
 * A table instead of Math.random() for the usual reason in this codebase: the
 * ambient layer renders on the server too, and a random left offset would be
 * a hydration mismatch on every load. Negative delays start the ambient layer
 * already populated, so opening the screen does not begin with an empty page
 * slowly filling up.
 */
const AMBIENT = [
  { x: '4%', size: 5, dur: 7.5, delay: -5.2, drift: '14px' },
  { x: '11%', size: 3, dur: 9.5, delay: -1.4, drift: '-18px' },
  { x: '19%', size: 6, dur: 6.4, delay: -3.8, drift: '22px' },
  { x: '27%', size: 4, dur: 11, delay: -8.1, drift: '-12px' },
  { x: '34%', size: 3, dur: 8.2, delay: -0.6, drift: '26px' },
  { x: '42%', size: 7, dur: 7, delay: -6.3, drift: '-20px' },
  { x: '50%', size: 4, dur: 10.5, delay: -2.9, drift: '16px' },
  { x: '57%', size: 5, dur: 6.8, delay: -4.7, drift: '-24px' },
  { x: '65%', size: 3, dur: 9, delay: -7.5, drift: '18px' },
  { x: '72%', size: 6, dur: 7.8, delay: -1.9, drift: '-14px' },
  { x: '80%', size: 4, dur: 11.5, delay: -5.8, drift: '28px' },
  { x: '87%', size: 5, dur: 6.2, delay: -3.1, drift: '-22px' },
  { x: '94%', size: 3, dur: 9.8, delay: -8.6, drift: '12px' },
];

/** The blast: denser, faster, and all of it inside the ~3s the event lasts. */
const BLAST = [
  { x: '6%', size: 9, dur: 2.1, delay: 0.9, drift: '30px' },
  { x: '14%', size: 6, dur: 1.8, delay: 1.15, drift: '-26px' },
  { x: '22%', size: 11, dur: 2.4, delay: 1.0, drift: '38px' },
  { x: '30%', size: 7, dur: 1.9, delay: 1.3, drift: '-34px' },
  { x: '38%', size: 10, dur: 2.2, delay: 1.05, drift: '24px' },
  { x: '46%', size: 6, dur: 1.7, delay: 1.4, drift: '-30px' },
  { x: '54%', size: 12, dur: 2.5, delay: 0.95, drift: '42px' },
  { x: '62%', size: 7, dur: 1.9, delay: 1.25, drift: '-28px' },
  { x: '70%', size: 9, dur: 2.3, delay: 1.1, drift: '32px' },
  { x: '78%', size: 6, dur: 1.8, delay: 1.45, drift: '-36px' },
  { x: '86%', size: 11, dur: 2.2, delay: 1.0, drift: '26px' },
  { x: '94%', size: 8, dur: 2.0, delay: 1.35, drift: '-22px' },
];

function Embers({ cast, className }) {
  return (
    <span className={className} aria-hidden="true">
      {cast.map((ember) => (
        <i
          key={ember.x}
          style={{
            left: ember.x,
            width: ember.size,
            height: ember.size,
            animationDuration: `${ember.dur}s`,
            animationDelay: `${ember.delay}s`,
            '--pk-drift': ember.drift,
          }}
        />
      ))}
    </span>
  );
}

/**
 * Does this browser want motion at all?
 *
 * Checked in JS rather than left to the CSS, because the reduced-motion rules
 * can only freeze this layer — and a frozen dragon is a 170px sticker parked
 * over the flag list with no way to leave. The honest response to the
 * preference is not to mount it.
 */
function motionWanted() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Scenery. Safe to leave mounted; it costs one compositor layer. */
export function PokeEmberfall() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(motionWanted()), []);
  if (!ready) return null;

  return <Embers cast={AMBIENT} className="pk-emberfall" />;
}

const DURATION_MS = 3400;

export default function PokeInferno({ onDone }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!motionWanted()) {
      // Nothing to show, but the caller is still waiting to be told it is
      // over — skipping the callback would leave the flag stuck on.
      if (onDone) onDone();
      return undefined;
    }
    setReady(true);
    const timer = setTimeout(() => onDone && onDone(), DURATION_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ready || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pk-inferno" aria-hidden="true">
      {/* The heat behind everything: a wash that sweeps the full width. */}
      <span className="pk-inferno-wash" />
      <span className="pk-inferno-flash" />

      {/* The flight path. The creature and its breath travel together, so the
          stream stays at the mouth without either being measured against the
          other in JS. */}
      <span className="pk-inferno-flight">
        <span className="pk-inferno-rider">
          <span className="pk-inferno-breath">
            <i />
            <i />
            <i />
          </span>
          <Pokemon name="charizard" size={170} />
        </span>
      </span>

      <Embers cast={BLAST} className="pk-inferno-embers" />
    </div>,
    document.body
  );
}
