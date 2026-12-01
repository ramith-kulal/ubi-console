'use client';

/**
 * PokeWild — the creatures that cross the whole window, not just the sidebar.
 *
 * Mounted once in app/layout.js, so it is on every screen, and it is the only
 * part of the theme that draws over the panels rather than behind them.
 *
 * ── Why it can never take a click ─────────────────────────────────────────
 *
 * The layer is fixed, full-screen and sits ABOVE the content. Without
 * `pointer-events: none` (poke-sprites.css) a Caterpie drifting across the
 * Delete button at the wrong second would eat the click, and on a console that
 * deletes applicant rows that is not a funny bug. Nothing in here is
 * interactive, nothing in here is focusable, and the whole layer is
 * aria-hidden: it is scenery, and the screen reads identically without it.
 *
 * ── Why the cast is written out rather than generated ─────────────────────
 *
 * `Math.random()` during render gives the server one arrangement and the
 * client another, and React logs a hydration mismatch on every single page
 * load. A fixed cast costs nothing and reads the same: sixteen creatures on
 * sixteen unrelated timings never visibly repeat anyway.
 *
 * ── Why the delays are negative ───────────────────────────────────────────
 *
 * A negative animation-delay starts the animation part-way through rather than
 * waiting. Without it the window is empty for the first twenty seconds after
 * every navigation and the whole thing looks broken; with it the route is
 * already busy on the first paint.
 */

import Pokemon from './Pokemon';

/**
 * Who is out, where, how big, how fast, and which way.
 *
 * `lane` is a percentage down the viewport, `peak` the opacity it holds while
 * crossing. The ones low on the screen are allowed to be bolder because
 * content rarely reaches there; anything crossing the middle is held faint
 * enough to read a table straight through.
 *
 * `fly` picks the glide instead of the trot — something that hovers must not
 * also bounce on an invisible floor.
 */
const CAST = [
  { name: 'zubat', lane: '6%', size: 28, dur: 38, delay: -22, rtl: true, peak: 0.26, fly: true },
  { name: 'pikachu', lane: '13%', size: 34, dur: 52, delay: -4, peak: 0.3 },
  { name: 'mew', lane: '19%', size: 26, dur: 74, delay: -11, peak: 0.24, fly: true },
  { name: 'charmander', lane: '27%', size: 30, dur: 61, delay: -35, rtl: true, peak: 0.28 },
  { name: 'gengar', lane: '34%', size: 30, dur: 66, delay: -19, rtl: true, peak: 0.22, fly: true },
  { name: 'bulbasaur', lane: '42%', size: 32, dur: 57, delay: -48, peak: 0.26 },
  { name: 'staryu', lane: '49%', size: 27, dur: 71, delay: -56, peak: 0.24, fly: true },
  { name: 'squirtle', lane: '56%', size: 31, dur: 49, delay: -30, rtl: true, peak: 0.27 },
  { name: 'togepi', lane: '61%', size: 26, dur: 63, delay: -37, peak: 0.26 },
  { name: 'eevee', lane: '67%', size: 33, dur: 44, delay: -8, peak: 0.3 },
  { name: 'geodude', lane: '72%', size: 32, dur: 59, delay: -5, rtl: true, peak: 0.3 },
  { name: 'lapras', lane: '77%', size: 40, dur: 83, delay: -41, rtl: true, peak: 0.3, fly: true },
  { name: 'vulpix', lane: '83%', size: 36, dur: 46, delay: -26, rtl: true, peak: 0.42 },
  { name: 'snorlax', lane: '86%', size: 44, dur: 95, delay: -62, rtl: true, peak: 0.36 },
  { name: 'caterpie', lane: '90%', size: 30, dur: 68, delay: -14, peak: 0.4 },
  { name: 'cubone', lane: '93%', size: 34, dur: 55, delay: -50, peak: 0.44 },
];

export default function PokeWild() {
  return (
    <div className="pk-wild-layer" aria-hidden="true">
      {CAST.map((who) => (
        <span
          key={`${who.name}-${who.lane}`}
          className={`pk-wild${who.rtl ? ' pk-wild-rtl' : ''}`}
          style={{
            '--pk-lane': who.lane,
            '--pk-dur': `${who.dur}s`,
            '--pk-delay': `${who.delay}s`,
            '--pk-peak': who.peak,
          }}
        >
          {/*
            Three nested spans because three transforms have to compose without
            overwriting each other: the outer one crosses the window, this one
            mirrors a right-to-left traveller so it faces the way it is going,
            and the inner one trots or glides on its own clock.
          */}
          <span className="pk-wild-inner">
            <span className={who.fly ? 'pk-wild-fly' : 'pk-wild-walk'}>
              <Pokemon name={who.name} size={who.size} idle />
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
