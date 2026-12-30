'use client';

/**
 * PokeInferno — a brief fire when a bypass is switched off.
 *
 * WHEN IT PLAYS
 *
 * On the Bypass screen, when an applied change ENABLES a bypass — the
 * direction that turns a check off. The screen already says so in words
 * ("Enable 2 bypasses & restart", in red); this is a half-second nod to the
 * same thing, not a second announcement of it.
 *
 * ── Deliberately small ────────────────────────────────────────────────────
 *
 * An earlier pass had this covering the whole viewport for four seconds: a
 * full-screen wall of fire, the page dimmed behind it, smoke, and a heat
 * shimmer distorting the console underneath. It was too much — this screen
 * exists to flip production flags, and an effect that takes the page over is
 * in the way of the job even when it is only there for a moment.
 *
 * What is left is a glow along the bottom edge, a small creature crossing
 * with a short flame, and a few embers. 1.6s. It reads at the edge of
 * vision and does not ask to be watched.
 *
 * The knobs are all in RESTRAINT below — one place to turn it further down,
 * or off.
 *
 * Everything here is pointer-events: none and aria-hidden. It sits over the
 * Apply button that triggered it, and a screen reader should not narrate a
 * dragon.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Pokemon from './Pokemon';
import FireCanvas from './FireCanvas';

/*
 * Ember lanes are fixed rather than random: a random left offset would be a
 * hydration mismatch on every render that reached the server.
 */

/** A handful of embers off the flame — not a fountain. */
const BLAST = [
  { x: '26%', size: 7, dur: 1.3, delay: 0.5, drift: '18px' },
  { x: '42%', size: 9, dur: 1.5, delay: 0.42, drift: '-22px' },
  { x: '58%', size: 6, dur: 1.2, delay: 0.6, drift: '24px' },
  { x: '71%', size: 8, dur: 1.4, delay: 0.48, drift: '-16px' },
  { x: '86%', size: 6, dur: 1.3, delay: 0.56, drift: '20px' },
];

/**
 * The wall of fire, as tongues across a 1200-unit stage.
 *
 * `h` is how far up the viewport that tongue reaches at its peak, `dur` how
 * fast it breathes and `delay` when it starts. The spread of durations is the
 * important column: give them all the same one and the wall pulses in unison
 * like a single object, which is the single most obvious tell of fake fire.
 */
/**
 * The wall of fire, as tongues across a 1200-unit stage.
 *
 * `h` is how far up the viewport that tongue reaches at its peak, `dur` how
 * fast it breathes and `delay` when it starts. The spread of durations is the
 * important column: give them all the same one and the wall pulses in unison
 * like a single object, which is the single most obvious tell of fake fire.
 */
/*
 * Smoke, above the flames.
 *
 * A fire with no smoke is one of the clearest tells that something is
 * animated rather than burning — real flame always carries soot and heated
 * air above the luminous part. These rise higher than the tongues, move
 * slower, and never reach full opacity, so they darken the page above the
 * fire instead of drawing attention to themselves.
 */
const TONGUES = [
  { x: 40, w: 150, h: 0.62, dur: 1.5, delay: 0.0 },
  { x: 150, w: 115, h: 0.44, dur: 1.15, delay: 0.22 },
  { x: 255, w: 175, h: 0.78, dur: 1.75, delay: 0.08 },
  { x: 370, w: 130, h: 0.5, dur: 1.3, delay: 0.34 },
  { x: 480, w: 190, h: 0.92, dur: 1.95, delay: 0.02 },
  { x: 600, w: 140, h: 0.56, dur: 1.45, delay: 0.26 },
  { x: 715, w: 165, h: 0.74, dur: 1.65, delay: 0.12 },
  { x: 830, w: 120, h: 0.46, dur: 1.2, delay: 0.38 },
  { x: 935, w: 180, h: 0.85, dur: 1.85, delay: 0.05 },
  { x: 1060, w: 135, h: 0.52, dur: 1.35, delay: 0.3 },
  { x: 1160, w: 155, h: 0.68, dur: 1.55, delay: 0.18 },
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
 * The gradients and the turbulence, defined once and referenced by url(#id).
 *
 * `baseFrequency` is animated with SMIL rather than CSS because CSS cannot
 * animate a filter primitive's attributes at all. Two values on the x/y pair,
 * and they are deliberately lopsided: a low x and a high y stretches the
 * noise cells vertically, which is what makes the distortion read as flame
 * climbing rather than as static being shaken.
 */
function FireDefs() {
  return (
    <svg className="pk-fire-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pk-flame-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#fffdf0" />
          <stop offset="14%" stopColor="#ffe89a" />
          <stop offset="34%" stopColor="#ffb02e" />
          <stop offset="58%" stopColor="#ff5c14" stopOpacity="0.88" />
          <stop offset="80%" stopColor="#c21f06" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#6b0f00" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="pk-breath-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="12%" stopColor="#fff3c0" />
          <stop offset="34%" stopColor="#ffc234" />
          <stop offset="62%" stopColor="#ff6a16" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#c01f04" stopOpacity="0" />
        </linearGradient>

        {/* The wall: large, slow, heavy displacement. */}
        <filter id="pk-warp" x="-35%" y="-25%" width="170%" height="150%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.009 0.028"
            numOctaves="3"
            seed="11"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              dur="7s"
              values="0.009 0.028;0.017 0.045;0.011 0.033;0.009 0.028"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="1.4" />
        </filter>

        {/* The breath: tighter and faster, because it is a jet and not a fire. */}
        <filter id="pk-warp-jet" x="-25%" y="-60%" width="150%" height="220%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.022 0.05"
            numOctaves="2"
            seed="4"
            result="jetnoise"
          >
            <animate
              attributeName="baseFrequency"
              dur="2.2s"
              values="0.022 0.05;0.04 0.08;0.022 0.05"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="jetnoise"
            scale="26"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Does this browser want motion at all?
 *
 * Checked in JS rather than left to the CSS, because the reduced-motion rules
 * can only freeze this layer — and a frozen dragon is a 240px sticker parked
 * over the flag list with no way to leave. The honest response to the
 * preference is not to mount it.
 */
function motionWanted() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Every dial, in one place.
 *
 * `fireHeight` is the one that matters most: as a fraction of the viewport it
 * decides whether this is a detail at the bottom of the screen or an event
 * covering the work. Keep it low — an earlier pass had the flame at 100% and
 * it took the page over.
 */
export const RESTRAINT = {
  durationMs: 1600,
  dragonSize: 110,
  fireHeight: '15vh',
};

const DURATION_MS = RESTRAINT.durationMs;

export default function PokeInferno({ onDone }) {
  const [ready, setReady] = useState(false);
  const [glFailed, setGlFailed] = useState(false);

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
    <div
      className="pk-inferno"
      aria-hidden="true"
      style={{ '--pk-fire-h': RESTRAINT.fireHeight }}
    >
      <FireDefs />

      {/* The flame: domain-warped fBm on the GPU, confined to a band along
          the bottom edge. No page dim behind it — the console stays readable
          the whole time this is on screen. */}
      <FireCanvas durationMs={DURATION_MS} onUnsupported={() => setGlFailed(true)} />

      {/*
        The wall. preserveAspectRatio="none" lets the 1200-unit stage stretch
        to whatever the viewport is, so the tongues spread across the full
        width on a laptop and on an ultrawide alike rather than bunching in
        the middle.
      */}
      <svg
        className="pk-firewall"
        viewBox="0 0 1200 600"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <g filter="url(#pk-warp)" style={{ display: glFailed ? '' : 'none' }}>
          {TONGUES.map((tongue) => (
            <ellipse
              key={tongue.x}
              className="pk-tongue"
              cx={tongue.x}
              cy={620}
              rx={tongue.w / 2}
              ry={tongue.w * 1.5}
              fill="url(#pk-flame-grad)"
              style={{
                animationDuration: `${tongue.dur}s`,
                animationDelay: `${tongue.delay}s`,
                '--pk-reach': tongue.h,
              }}
            />
          ))}
        </g>
      </svg>

      {/* The light the wall throws onto the room. */}
      <span className="pk-fire-glow" />

      {/*
        The flight path, in two nested spans so the transforms compose: the
        outer one carries the creature across the viewport, the inner one
        gives it the rise and fall of real flight. One element doing both
        would need the two curves multiplied together by hand in every frame.
      */}
      <span className="pk-inferno-flight">
        <span className="pk-inferno-rider">
          <svg
            className="pk-breath"
            viewBox="0 0 400 160"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <g filter="url(#pk-warp-jet)">
              {/* A cone, not a bar: wide at the far end is what a jet of
                  flame does as it loses pressure and entrains air. */}
              <path
                className="pk-breath-jet"
                d="M0 74C70 66 150 54 250 36C330 22 380 14 400 10L400 150C380 146 330 138 250 124C150 106 70 94 0 86Z"
                fill="url(#pk-breath-grad)"
              />
              <path
                className="pk-breath-core"
                d="M0 76C60 72 130 64 215 52C290 42 340 36 360 33L360 127C340 124 290 118 215 108C130 96 60 88 0 84Z"
                fill="url(#pk-breath-grad)"
              />
            </g>
          </svg>

          <Pokemon name="cinderwyrm" size={RESTRAINT.dragonSize} />
        </span>
      </span>

      <Embers cast={BLAST} className="pk-inferno-embers" />

      {/* One bloom at the instant the breath lands, so the sweep has a peak. */}
      <span className="pk-inferno-flash" />
    </div>,
    document.body
  );
}
