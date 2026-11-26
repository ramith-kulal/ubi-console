/**
 * Pokemon.js — the sprite registry for Poké mode.
 *
 * Each creature is inline SVG on a 64×64 viewBox, drawn as original stylised
 * shapes rather than traced artwork, and all of them are drawn to one contract
 * so they read as a set: flat fills from a fixed palette, a 2px #2b2b33 outline
 * on every major shape, and nothing touching the edge of the box.
 *
 * The parts are grouped — `.pk-body`, `.pk-tail`, `.pk-head`, in that paint
 * order — and that grouping is load-bearing. app/poke-sprites.css animates the
 * groups on deliberately mismatched periods, which is what makes a creature
 * look like it is breathing rather than like a picture being scaled. Keep the
 * group names if you add one.
 *
 * Everything here is decoration: the sprite is always aria-hidden and is never
 * the only thing saying something. Whatever a creature is reacting to is in the
 * text beside it. With Poké mode off, poke-sprites.css hides them entirely.
 */

/* eslint-disable react/no-unknown-property */

const SPRITES = {
  pikachu: (
    <>
      <g className="pk-body">
        <path d="M24.5 41 Q20 42.4 19.6 45.8 Q19.4 48.1 21.8 47.3 Q24.2 46.3 25.4 43.6 Z M39.5 41 Q44 42.4 44.4 45.8 Q44.6 48.1 42.2 47.3 Q39.8 46.3 38.6 43.6 Z" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="45" rx="10" ry="8.5" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="47" rx="6.5" ry="4.8" fill="#ffe884" />
        <ellipse cx="26" cy="52.5" rx="5.2" ry="3.2" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="38" cy="52.5" rx="5.2" ry="3.2" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M41.6 49.6 L46.4 44.6 L45.4 37.4 L48.9 25.6 L56.3 28.8 L51.8 38 L54.2 47 L46.4 54.4 Z" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M41.6 49.6 L43.4 47.7 L48.6 52.3 L46.4 54.4 Z" fill="#c98b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M26 21 L16.5 9 Q15 7 13.8 9.4 L19.5 24.5 Z M38 21 L47.5 9 Q49 7 50.2 9.4 L44.5 24.5 Z" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M20.8 14.4 L16.5 9 Q15 7 13.8 9.4 L16.6 17 Z M43.2 14.4 L47.5 9 Q49 7 50.2 9.4 L47.4 17 Z" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="29.5" rx="15.5" ry="13.5" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="23" cy="36" r="3.3" fill="#ff5a5a" />
        <circle cx="41" cy="36" r="3.3" fill="#ff5a5a" />
        <ellipse cx="24.5" cy="30" rx="2.7" ry="3.3" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="39.5" cy="30" rx="2.7" ry="3.3" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="25.5" cy="28.8" r="1" fill="#ffe884" />
        <circle cx="40.5" cy="28.8" r="1" fill="#ffe884" />
        <path d="M28.5 39 Q32 42 35.5 39" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  charmander: (
    <>
      <g className="pk-body">
        <ellipse cx="19.5" cy="52" rx="6.5" ry="4" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="34.5" cy="52" rx="6.5" ry="4" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M15 36.5C10.5 37 9 40.5 10.5 43C12 45 15 44 15.8 41.5Z" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M39 36.5C43.5 37 45 40.5 43.5 43C42 45 39 44 38.2 41.5Z" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M27 29C18.5 29 13.5 36 13.5 42.5C13.5 48 19 51 27 51C35 51 40.5 48 40.5 42.5C40.5 36 35.5 29 27 29Z" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="27" cy="43.5" rx="8.5" ry="6.5" fill="#ffd9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M36 48C45 50 51 45 51.5 37C51.9 32 50.2 28.5 48.3 26.4L44.2 29.6C45.8 32 46.6 35 46.3 38.2C45.8 43.5 41.5 45 36.8 43.2Z" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M48 9.5C52 14 55 17.5 55 21C55 25 52 27.5 48 27.5C44 27.5 41 25 41 21C41 17.5 44.5 14 48 9.5Z" fill="#ff6b35" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M48 16C50 18.5 51.5 20.5 51.5 22.5C51.5 24.8 50 26 48 26C46 26 44.5 24.8 44.5 22.5C44.5 20.5 46 18.5 48 16Z" fill="#ffc93c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M27 10.5C35.8 10.5 41 16.2 41 23C41 28.6 37.6 33 32.4 34.8C31.2 36.6 22.8 36.6 21.6 34.8C16.4 33 13 28.6 13 23C13 16.2 18.2 10.5 27 10.5Z" fill="#ff9b52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="20.5" cy="25" rx="3" ry="3.9" fill="#2b2b33" />
        <ellipse cx="33.5" cy="25" rx="3" ry="3.9" fill="#2b2b33" />
        <circle cx="21.7" cy="23.4" r="1.1" fill="#ffd9a0" />
        <circle cx="34.7" cy="23.4" r="1.1" fill="#ffd9a0" />
        <path d="M23 30.8C24.8 33.4 29.2 33.4 31 30.8" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  bulbasaur: (
    <>
      <g className="pk-body">
        <ellipse cx="37" cy="25" rx="12.5" ry="11.5" fill="#6fbf5e" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="31" cy="21" rx="5" ry="3" fill="#8fd97a" />
        <path d="M33 15.5 C28.8 14.1 27.6 10.5 29.8 9.1 C32.6 10.3 34.2 12.7 33 15.5 Z M42.5 15.5 C46.7 14 47.9 10.3 45.7 9 C42.9 10.2 41.3 12.6 42.5 15.5 Z" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M24 41 L24 49.5 Q24 53 27.5 53 Q31 53 31 49.5 L31 41 Z M46 41 L46 49.5 Q46 53 49.5 53 Q53 53 53 49.5 L53 41 Z" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M13 43 L13 51.5 Q13 56 17.5 56 Q22 56 22 51.5 L22 43 Z M37 43 L37 51.5 Q37 56 42 56 Q47 56 47 51.5 L47 43 Z" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="36" cy="39" rx="17" ry="10" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="42" cy="44" rx="3.6" ry="2.9" fill="#3f8f7f" />
        <ellipse cx="48" cy="37" rx="3.2" ry="2.6" fill="#3f8f7f" />
      </g>
      <g className="pk-tail">
        <path d="M51.6 35.2 C54.6 33.2 56 31 54.6 30 C53.4 29.3 52.6 32 52.8 37.8 Z" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="12.5,27.5 8.5,17 19.5,23" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="31.5,28 35.5,16 25,23" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="22" cy="35" rx="14" ry="13" fill="#7fd1c1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="15.5" cy="37" rx="3.1" ry="3.9" fill="#2b2b33" />
        <ellipse cx="28" cy="37" rx="3.1" ry="3.9" fill="#2b2b33" />
        <circle cx="14.4" cy="35.6" r="1.1" fill="#7fd1c1" />
        <circle cx="26.9" cy="35.6" r="1.1" fill="#7fd1c1" />
        <path d="M16 43 C18.5 47.6 25.5 47.6 28 43 C25.5 44.6 18.5 44.6 16 43 Z" fill="#2b2b33" />
      </g>
    </>
  ),

  squirtle: (
    <>
      <g className="pk-body">
        <ellipse cx="22" cy="52" rx="6.2" ry="3.6" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="42" cy="52" rx="6.2" ry="3.6" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M19 33C13 33 9.5 36.5 11 41C12 44 16.5 43.5 18.5 40Z" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M45 33C51 33 54.5 36.5 53 41C52 44 47.5 43.5 45.5 40Z" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="41" rx="15" ry="12.5" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="42" rx="10.5" ry="9" fill="#e8b06b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="42.5" rx="7" ry="6" fill="#f2e6cf" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M21.6 42a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M39.2 42a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0" fill="#c98b4b" />
      </g>
      <g className="pk-tail">
        <path d="M45 46C50 44 56 46.5 54.6 50.4C53.6 53.2 49.6 53.6 48.6 51.4C48 50 49.6 48.6 50.8 49.8C49.8 47.4 47 47 45.4 48.6Z" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <ellipse cx="32" cy="23" rx="14" ry="12.5" fill="#6fc3e8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M19.9 29a2.6 1.8 0 1 0 5.2 0a2.6 1.8 0 1 0 -5.2 0M38.9 29a2.6 1.8 0 1 0 5.2 0a2.6 1.8 0 1 0 -5.2 0" fill="#e8b06b" />
        <ellipse cx="26" cy="24.5" rx="4.2" ry="5.2" fill="#f2e6cf" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="38" cy="24.5" rx="4.2" ry="5.2" fill="#f2e6cf" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="26" cy="25.6" r="2.3" fill="#2b2b33" />
        <circle cx="38" cy="25.6" r="2.3" fill="#2b2b33" />
        <path d="M24.2 24.4a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0M36.2 24.4a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0" fill="#f2e6cf" />
        <path d="M28.5 31.2Q32 34.6 35.5 31.2" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  eevee: (
    <>
      <g className="pk-body">
        <path d="M 18 48 a 3.5 3.5 0 0 1 3.5 3.5 v 1.5 a 3.5 3.5 0 0 1 -7 0 v -1.5 a 3.5 3.5 0 0 1 3.5 -3.5 Z M 44 48 a 3.5 3.5 0 0 1 3.5 3.5 v 1.5 a 3.5 3.5 0 0 1 -7 0 v -1.5 a 3.5 3.5 0 0 1 3.5 -3.5 Z M 27 47 a 3 3 0 0 1 3 3 v 3.5 a 3 3 0 0 1 -6 0 v -3.5 a 3 3 0 0 1 3 -3 Z M 35 47 a 3 3 0 0 1 3 3 v 3.5 a 3 3 0 0 1 -6 0 v -3.5 a 3 3 0 0 1 3 -3 Z" fill="#a06a33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="31" cy="42" rx="12.5" ry="9" fill="#c98b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M 16 34 C 13.5 42, 16 48, 21 49.5 C 24.5 52, 27 48.5, 31 50 C 35 51.5, 37.5 48, 41 49.5 C 46 48, 48.5 42, 46 34 Z" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M 42 46 C 42.5 38, 43 32, 45.5 27 C 48.5 21.5, 55 23.5, 54 31.5 C 53 40, 50 46, 45.5 48 Z" fill="#c98b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M 43 35.4 C 43.5 32.3, 44.3 29.5, 45.5 27 C 48.5 21.5, 55 23.5, 54 31.5 C 53.5 35.8, 52.5 39.4, 51.1 42.2 C 48.5 40.3, 45 38.2, 43 35.4 Z" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M 23 14 L 11 9 Q 11.5 20 18 27 Z" fill="#a06a33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M 37 14 L 49 9 Q 48.5 20 42 27 Z" fill="#a06a33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="30" cy="25" rx="14" ry="12.5" fill="#c98b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="23" cy="26" rx="2.4" ry="3.1" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="37" cy="26" rx="2.4" ry="3.1" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="21.9" cy="24.6" r="1.15" fill="#f2e0c0" />
        <circle cx="35.9" cy="24.6" r="1.15" fill="#f2e0c0" />
        <polygon points="27.9,30.3 32.1,30.3 30,33.1" fill="#2b2b33" />
        <path d="M 30 33 Q 28.4 35.8 26.6 34.3 M 30 33 Q 31.6 35.8 33.4 34.3" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  snorlax: (
    <>
      <g className="pk-body">
        <path d="M32 23C20 23 11 31 10 41C9 49 14 53 23 53L41 53C50 53 55 49 54 41C53 31 44 23 32 23Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M15.5 29.5C9 31.5 8 40 12.5 43.5C16 46.2 20 43.5 19 38.5C18 34 18.5 30.5 15.5 29.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M48.5 29.5C55 31.5 56 40 51.5 43.5C48 46.2 44 43.5 45 38.5C46 34 45.5 30.5 48.5 29.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="36" rx="14" ry="9.5" fill="#e8dcc0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M14 44.5C9 46 8.5 52.5 14 54C20 55.5 26.5 53 25.5 48.5C24.5 44.5 18 43 14 44.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M50 44.5C55 46 55.5 52.5 50 54C44 55.5 37.5 53 38.5 48.5C39.5 44.5 46 43 50 44.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M14.2 50.2L13.4 47.2M18 50L18 46.8M21.8 50.2L22.6 47.2" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M49.8 50.2L50.6 47.2M46 50L46 46.8M42.2 50.2L41.4 47.2" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M26 12C24 6.5 18.5 7 18.5 12.5C18.5 15.5 22 16.5 25 15.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M38 12C40 6.5 45.5 7 45.5 12.5C45.5 15.5 42 16.5 39 15.5Z" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="19" rx="11.5" ry="10.5" fill="#4a6d8c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M23.5 22Q26.5 18.6 29.5 22M34.5 22Q37.5 18.6 40.5 22" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="26" rx="3" ry="2" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),
};

/**
 * How each species behaves.
 *
 * `behaviour` is a class from poke-sprites.css that goes on the <svg> itself,
 * so motion travels with the species instead of being repeated at every call
 * site. `floats` tells a caller the creature has no ground contact — the
 * sidebar patrol uses it to withhold the trot, because something hovering that
 * also bounces on an invisible floor looks broken rather than airborne. The
 * rest name wrapper effects, which live outside the SVG so they are free to
 * leave the viewBox.
 */
const TRAITS = {
  pikachu: { sparks: true },
  charmander: {},
  bulbasaur: {},
  squirtle: {},
  eevee: {},
  snorlax: {},
};

/** Display order, also the order PokeStrip cycles through. */
export const SPECIES = Object.keys(SPRITES);

/** Behaviour and effects for one species; always an object, never undefined. */
export function traitsFor(name) {
  return TRAITS[name] || {};
}

/** "pikachu" -> "Pikachu", for the labels that carry the meaning. */
export function speciesLabel(name) {
  if (!name) return '';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Pick a creature from a string, stably.
 *
 * Deterministic on purpose. A random species would differ between the server
 * render and the client one, and React would log a hydration mismatch on every
 * load — an expensive warning to pay for a joke. Hashing the seed also means a
 * given table always shows the same creature, which turns the sprite into a
 * weak landmark instead of noise.
 */
export function speciesFor(seed) {
  const text = String(seed ?? '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return SPECIES[hash % SPECIES.length];
}

/**
 * The effects that belong to a species — Pikachu's sparks, Psyduck's sweat,
 * Jigglypuff's notes, the gleam off Meowth's coin.
 *
 * Rendered as a sibling of the sprite rather than inside it, because an SVG
 * clips to its viewBox and half the point of a sweat drop is that it falls out
 * of the frame. The caller supplies the positioned wrapper.
 */
export function PokemonFx({ name }) {
  const traits = traitsFor(name);

  return (
    <>
      {traits.sparks ? (
        <span className="pk-fx pk-sparks" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : null}

      {traits.sweat ? (
        <span className="pk-fx pk-sweat" aria-hidden="true">
          <i />
          <i />
        </span>
      ) : null}

      {traits.notes ? (
        <span className="pk-fx pk-notes" aria-hidden="true">
          <i>♪</i>
          <i>♫</i>
        </span>
      ) : null}

      {traits.gleam ? <span className="pk-gleam" aria-hidden="true" /> : null}
    </>
  );
}

/**
 * One creature.
 *
 * `size` is written as a CSS variable rather than width/height so the
 * stylesheet keeps control of the box and the transforms in one place.
 */
export default function Pokemon({ name, size = 32, idle = false, className = '' }) {
  const sprite = SPRITES[name];
  if (!sprite) return null;

  const classes = ['pk', idle ? 'pk-idle' : '', traitsFor(name).behaviour || '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      className={classes}
      viewBox="0 0 64 64"
      style={{ '--pk-size': `${size}px` }}
      aria-hidden="true"
      focusable="false"
    >
      {sprite}
    </svg>
  );
}
