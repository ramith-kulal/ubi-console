'use client';

/**
 * PokeCelebrate — the full-screen catch.
 *
 * A ball arcs in from off-screen, lands, shakes three times with the shakes
 * getting smaller, bursts into two shockwaves and twelve pieces of confetti,
 * and the creature pops out of it and drifts away. About two and a half
 * seconds, over the whole window.
 *
 * ── It is a flourish over a thing that has already happened ───────────────
 *
 * This renders AFTER a change has gone through and been reported in plain
 * words in the notice bar. It carries no information of its own: no count, no
 * table name, no row id. If it never rendered, nobody would be missing
 * anything — which is the test every piece of this theme has to pass, because
 * this console is where someone deletes an applicant row.
 *
 * It is `aria-hidden` and `pointer-events: none`, so it is invisible to a
 * screen reader and cannot intercept a click on whatever is underneath while
 * it plays.
 *
 * ── Replaying it ──────────────────────────────────────────────────────────
 *
 * CSS animations do not restart on an element that survives a re-render.
 * The caller gives this a `key` that changes per catch, so React replaces the
 * node and the sequence plays from the top. That is cheaper and far more
 * honest than forcing a reflow to retrigger it.
 */

import Pokemon from './Pokemon';
import PokeBall from './PokeBall';

/**
 * Twelve pieces, each with its own angle, distance and colour.
 *
 * The angle and distance are handed to CSS as custom properties so a single
 * keyframe serves all twelve — `rotate(var(--pk-a)) translateX(var(--pk-d))`
 * throws a piece outward along its own spoke. Twelve near-identical keyframe
 * blocks would be the alternative.
 */
const CONFETTI = [
  { a: '8deg', d: '210px', c: '#ffcb05' },
  { a: '38deg', d: '170px', c: '#ee4b4b' },
  { a: '66deg', d: '230px', c: '#49a7ff' },
  { a: '97deg', d: '160px', c: '#35d6a0' },
  { a: '124deg', d: '205px', c: '#ffcb05' },
  { a: '152deg', d: '180px', c: '#ee4b4b' },
  { a: '183deg', d: '225px', c: '#49a7ff' },
  { a: '212deg', d: '165px', c: '#ffd93b' },
  { a: '241deg', d: '200px', c: '#35d6a0' },
  { a: '271deg', d: '175px', c: '#ee4b4b' },
  { a: '302deg', d: '235px', c: '#49a7ff' },
  { a: '333deg', d: '185px', c: '#ffcb05' },
];

export default function PokeCelebrate({ species = 'pikachu' }) {
  return (
    <div className="pk-cele" aria-hidden="true">
      <div className="pk-cele-stage">
        <span className="pk-cele-ring" />
        <span className="pk-cele-ring pk-cele-ring-b" />

        <PokeBall size={46} />

        <span className="pk-cele-confetti">
          {CONFETTI.map((piece, i) => (
            <i
              key={i}
              style={{ '--pk-a': piece.a, '--pk-d': piece.d, '--pk-c': piece.c }}
            />
          ))}
        </span>

        <span className="pk-cele-star">
          <Pokemon name={species} size={92} idle />
        </span>
      </div>
    </div>
  );
}
