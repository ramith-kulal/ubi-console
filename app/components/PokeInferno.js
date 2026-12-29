'use client';

/**
 * PokeInferno — the full-screen fire, and the embers that live under it.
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
 * ── How the fire is actually made ─────────────────────────────────────────
 *
 * Not blurred gradients. Blurred gradients read as orange fog, because real
 * flame has a hard, constantly-reshaping edge and fog does not.
 *
 * What is here is the real technique: flame-shaped geometry filled with a
 * white-hot-to-transparent gradient, pushed through an SVG
 * `feTurbulence` → `feDisplacementMap` pair whose `baseFrequency` is itself
 * animated. The turbulence is a moving noise field; the displacement map
 * shoves every pixel of the flame sideways by however much noise sits under
 * it. That is what produces licking, splitting, curling edges that never
 * repeat — one filter doing what would otherwise need a sprite sheet.
 *
 * Everything is stacked with `mix-blend-mode: screen` so overlapping tongues
 * ADD light the way real flame does, instead of painting over each other.
 *
 * Two exports, because they are two different jobs:
 *
 *   PokeEmberfall  ambient. Mounted for as long as the screen is open, drifts
 *                  embers up the whole page at low opacity. Deliberately
 *                  cheap — plain elements, no filter. It runs for minutes.
 *   PokeInferno    the event. A wall of fire climbs the whole viewport, the
 *                  dragon crosses it breathing a turbulent stream, the screen
 *                  blooms, embers blast upward. ~4.2s, then it removes itself.
 *
 * ── Two fires, and why both exist ─────────────────────────────────────────
 *
 * The wall is drawn by FireCanvas, a GPU fragment shader — domain-warped fBm,
 * which is what real-time fire is actually made of and a long way past what a
 * filter chain can reach. The SVG tongues below are the fallback, rendered
 * only when WebGL cannot be had. That is not a theoretical branch: remote
 * desktops, locked-down VMs and software rendering all refuse WebGL, and this
 * console is run over tunnels into exactly that sort of machine. The smoke
 * and the heat haze are SVG and CSS either way, so the fallback is a
 * downgrade in the flame and nothing else.
 *
 * Everything here is pointer-events: none and aria-hidden. It covers the whole
 * page including the Apply button that triggered it, so without that the user
 * would be locked out of their own screen for four seconds — and a screen
 * reader would narrate a dragon.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Pokemon from './Pokemon';
import FireCanvas from './FireCanvas';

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

/** The blast: denser, faster, brighter, and all inside the event's window. */
const BLAST = [
  { x: '5%', size: 10, dur: 2.4, delay: 1.0, drift: '34px' },
  { x: '12%', size: 6, dur: 2.0, delay: 1.3, drift: '-28px' },
  { x: '19%', size: 13, dur: 2.7, delay: 1.1, drift: '42px' },
  { x: '26%', size: 7, dur: 2.1, delay: 1.5, drift: '-38px' },
  { x: '33%', size: 11, dur: 2.5, delay: 1.15, drift: '26px' },
  { x: '40%', size: 6, dur: 1.9, delay: 1.6, drift: '-32px' },
  { x: '47%', size: 14, dur: 2.8, delay: 1.05, drift: '46px' },
  { x: '54%', size: 8, dur: 2.2, delay: 1.4, drift: '-30px' },
  { x: '61%', size: 10, dur: 2.6, delay: 1.2, drift: '36px' },
  { x: '68%', size: 6, dur: 2.0, delay: 1.55, drift: '-40px' },
  { x: '75%', size: 12, dur: 2.4, delay: 1.1, drift: '28px' },
  { x: '82%', size: 7, dur: 2.1, delay: 1.45, drift: '-24px' },
  { x: '89%', size: 11, dur: 2.6, delay: 1.25, drift: '38px' },
  { x: '96%', size: 6, dur: 1.9, delay: 1.5, drift: '-18px' },
];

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
const SMOKE = [
  { x: 120, w: 300, dur: 5.2, delay: 0.5, drift: -60 },
  { x: 390, w: 360, dur: 6.1, delay: 0.2, drift: 40 },
  { x: 660, w: 320, dur: 5.6, delay: 0.75, drift: -45 },
  { x: 930, w: 380, dur: 6.5, delay: 0.35, drift: 55 },
  { x: 1140, w: 280, dur: 5.0, delay: 0.9, drift: -30 },
];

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

        <linearGradient id="pk-smoke-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#5a4038" stopOpacity="0.5" />
          <stop offset="40%" stopColor="#3a2a28" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#1a1416" stopOpacity="0" />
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

        {/* Smoke: very low frequency and a big scale, so it billows in slow
            lobes instead of flickering. The same primitive pair tuned the
            other way from the flame. */}
        <filter id="pk-warp-smoke" x="-40%" y="-30%" width="180%" height="160%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.004 0.009"
            numOctaves="2"
            seed="23"
            result="smokenoise"
          >
            <animate
              attributeName="baseFrequency"
              dur="12s"
              values="0.004 0.009;0.008 0.014;0.004 0.009"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="smokenoise"
            scale="70"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="9" />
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

/** Scenery. Safe to leave mounted; it costs one compositor layer. */
export function PokeEmberfall() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(motionWanted()), []);
  if (!ready) return null;

  return <Embers cast={AMBIENT} className="pk-emberfall" />;
}

const DURATION_MS = 4200;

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
    <div className="pk-inferno" aria-hidden="true">
      <FireDefs />

      {/* Everything behind the fire drops back, so the fire is the light. */}
      <span className="pk-fire-dim" />

      {/* The real flame: domain-warped fBm on the GPU. */}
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
        {/* Behind the flame, so the luminous part always reads in front of
            its own smoke. */}
        <g filter="url(#pk-warp-smoke)">
          {SMOKE.map((puff) => (
            <ellipse
              key={puff.x}
              className="pk-smoke"
              cx={puff.x}
              cy={600}
              rx={puff.w / 2}
              ry={puff.w * 0.95}
              fill="url(#pk-smoke-grad)"
              style={{
                animationDuration: `${puff.dur}s`,
                animationDelay: `${puff.delay}s`,
                '--pk-smoke-drift': `${puff.drift}px`,
              }}
            />
          ))}
        </g>

        {/* Only when the GPU path is unavailable — otherwise the shader is
            the flame and these would double it. */}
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
        Heat shimmer over the page itself.

        backdrop-filter rather than a painted layer, so it distorts the actual
        console underneath — the table, the flag rows, whatever is there. It
        is what air above a fire does to everything seen through it, and it is
        the one effect here that makes the fire feel like it is IN the room
        rather than drawn on the glass in front of it.
      */}
      <span className="pk-heat-haze" />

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

          <Pokemon name="cinderwyrm" size={240} />
        </span>
      </span>

      <Embers cast={BLAST} className="pk-inferno-embers" />

      {/* One bloom at the instant the breath lands, so the sweep has a peak. */}
      <span className="pk-inferno-flash" />
    </div>,
    document.body
  );
}
