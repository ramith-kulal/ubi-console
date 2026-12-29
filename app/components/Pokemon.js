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

  jigglypuff: (
    <>
      <g className="pk-body">
        <ellipse cx="12.5" cy="37" rx="4.6" ry="3.6" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="51.5" cy="37" rx="4.6" ry="3.6" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="24" cy="52" rx="5.6" ry="3.2" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="40" cy="52" rx="5.6" ry="3.2" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="33" rx="21" ry="19.5" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M21 17.5 L15.5 9 Q23 9.5 26.5 15 Z" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M43 17.5 L48.5 9 Q41 9.5 37.5 15 Z" fill="#f9b8d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M26 16.5 Q20 11 26.5 8.5 Q33 7.5 31.5 14.5 Z" fill="#f48fb6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="24" cy="31" rx="5.2" ry="6.6" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="40" cy="31" rx="5.2" ry="6.6" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="24.4" cy="32" r="3.4" fill="#7fc4e8" />
        <circle cx="40.4" cy="32" r="3.4" fill="#7fc4e8" />
        <circle cx="24.4" cy="32" r="1.8" fill="#2b2b33" />
        <circle cx="40.4" cy="32" r="1.8" fill="#2b2b33" />
        <circle cx="22.8" cy="29.6" r="1.3" fill="#f6f8fb" />
        <circle cx="38.8" cy="29.6" r="1.3" fill="#f6f8fb" />
        <path d="M28.5 42 Q32 46 35.5 42" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  psyduck: (
    <>
      <g className="pk-body">
        <path d="M20.5 32 Q13 30 12.5 22.5 Q12.5 18.5 16.5 20.5 Q17.5 26 21.5 28.5 Z" fill="#f7d354" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M43.5 32 Q51 30 51.5 22.5 Q51.5 18.5 47.5 20.5 Q46.5 26 42.5 28.5 Z" fill="#f7d354" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="54" rx="5.4" ry="2.8" fill="#e8a33d" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="39" cy="54" rx="5.4" ry="2.8" fill="#e8a33d" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="44" rx="12" ry="10" fill="#f7d354" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M27.5 12.5 L26 7 M32 11.5 L32 6.5 M36.5 12.5 L38 7" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="23" rx="14" ry="12" fill="#f7d354" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="29" rx="10" ry="5.4" fill="#e8a33d" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="24" cy="20" rx="4.3" ry="3.5" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="40" cy="20" rx="4.3" ry="3.5" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="24" cy="20.6" r="1.15" fill="#2b2b33" />
        <circle cx="40" cy="20.6" r="1.15" fill="#2b2b33" />
      </g>
    </>
  ),

  meowth: (
    <>
      <g className="pk-body">
        <ellipse cx="22" cy="50" rx="4.6" ry="3.1" fill="#d9bd92" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="42" cy="50" rx="4.6" ry="3.1" fill="#d9bd92" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="43" rx="11" ry="9.6" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M41.5 45 Q51.5 43.5 51.5 35.5 Q51.5 29.5 46.5 28.5 Q49.5 32.5 48 36.5 Q46.5 41 41 41.5 Z" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="47" cy="28" rx="3.4" ry="2.8" fill="#d9bd92" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="19.5,16 15,6.5 27,12.5" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="44.5,16 49,6.5 37,12.5" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="20.5,14.8 18.5,9.5 25,12.8" fill="#d9bd92" />
        <polygon points="43.5,14.8 45.5,9.5 39,12.8" fill="#d9bd92" />
        <ellipse cx="32" cy="25" rx="14" ry="12" fill="#f2e0c0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="17" rx="5.6" ry="4" fill="#ffcb05" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="17" rx="3.2" ry="2.1" fill="#e0a800" />
        <path d="M20.5 27.5 L12.5 25.5 M20.5 30 L12.5 30.5 M43.5 27.5 L51.5 25.5 M43.5 30 L51.5 30.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="25" rx="2.9" ry="2.3" fill="#2b2b33" />
        <ellipse cx="39" cy="25" rx="2.9" ry="2.3" fill="#2b2b33" />
        <polygon points="30,29.5 34,29.5 32,31.5" fill="#2b2b33" />
        <path d="M26 32.5 Q32 37.5 38 32.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  gengar: (
    <>
      <g className="pk-body">
        <path d="M18 21 L15.5 11 L24 17 L26.5 8.5 L32 15 L37.5 8.5 L40 17 L48.5 11 L46 21 Z" fill="#5e4484" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="12.5" cy="40" rx="5" ry="4" fill="#7a5ba8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="51.5" cy="40" rx="5" ry="4" fill="#7a5ba8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="23.5" cy="52" rx="6" ry="3.6" fill="#7a5ba8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="40.5" cy="52" rx="6" ry="3.6" fill="#7a5ba8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M12 36 Q12 16.5 32 14.5 Q52 16.5 52 36 Q52 51.5 32 52.5 Q12 51.5 12 36 Z" fill="#7a5ba8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M19.5 29 Q25 24.5 30.5 29 Q25 31.5 19.5 29 Z" fill="#ff5a5a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M44.5 29 Q39 24.5 33.5 29 Q39 31.5 44.5 29 Z" fill="#ff5a5a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M18.5 36 Q32 49.5 45.5 36 Z" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M24.5 38.5 L26 43 M30 39.8 L31 44.6 M36 39.3 L37.5 43.6" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  magikarp: (
    <>
      <g className="pk-body">
        <path d="M27.5 41 L25.5 52.5 L36 45.5 Z" fill="#f9d84a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M24.5 23 L27.5 11.5 L34.5 20.5 Z" fill="#f9d84a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="30" cy="34" rx="18" ry="12" fill="#ff8a4c" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="30" cy="39" rx="12" ry="4.8" fill="#ffcaa0" />
        <path d="M17.5 30 Q30 25.5 42.5 30" fill="none" stroke="#e2703a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M45.5 34 L56.5 24.5 L55 44.5 Z" fill="#f9d84a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M12.5 39 Q9.5 46 13.5 50.5 M15 39.5 Q14 47 19 50.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="12.5" cy="35.5" rx="4.2" ry="3.2" fill="#f2a0b0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="20.5" cy="29.5" r="4.1" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="20.5" cy="30" r="1.7" fill="#2b2b33" />
      </g>
    </>
  ),

  ditto: (
    <>
      <g className="pk-body">
        <path d="M14.5 38.5C9.6 38 8.2 43 10.2 46.6C11.8 49.3 15.2 48.6 16 45.4Z" fill="#b98fd9" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M49.5 38.5C54.4 38 55.8 43 53.8 46.6C52.2 49.3 48.8 48.6 48 45.4Z" fill="#b98fd9" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M12.6 44C12 33.5 17.5 23 26 20.8C30.5 19.6 36 19.5 40.5 21.2C48 24 52 31.5 51.4 40.5C51 47 46.5 51.8 39 52.4C33 52.9 27 52.9 21 52.2C15.5 51.5 13 48.5 12.6 44Z" fill="#b98fd9" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M16.8 35.2C18.4 27.4 24.6 22.8 32 22.6C39.4 22.4 45.8 26 48.8 32.2C44.6 27.8 38.4 26.2 31.8 26.4C24.8 26.6 19.6 29.6 16.8 35.2Z" fill="#cfaae8" />
      </g>
      <g className="pk-head">
        <ellipse cx="22.5" cy="38" rx="3" ry="1.6" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="41.5" cy="38" rx="3" ry="1.6" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M27.6 45.2L36.4 45.2" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  mew: (
    <>
      <g className="pk-body">
        <ellipse cx="21.5" cy="36.5" rx="3.6" ry="2.8" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="38.5" cy="36.5" rx="3.6" ry="2.8" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="45" rx="4.2" ry="3.3" fill="#e88fb8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="35" cy="45" rx="4.2" ry="3.3" fill="#e88fb8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="30" cy="38" rx="9.5" ry="8.2" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M36 42 Q50 47.5 51 35 Q51.5 27.5 47 24.5 L49.5 27.5 Q48.5 34 46.5 36.5 Q44 41 36 39 Z" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="47.5" cy="23" rx="4" ry="3.1" fill="#e88fb8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="21,15 18.5,7 28,13" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="39,15 41.5,7 32,13" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="30" cy="24" rx="12" ry="11" fill="#f6b8d6" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="24" rx="2.6" ry="3.2" fill="#4a7fc1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="35" cy="24" rx="2.6" ry="3.2" fill="#4a7fc1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="24" cy="22.7" r="1.05" fill="#f6f8fb" />
        <circle cx="34" cy="22.7" r="1.05" fill="#f6f8fb" />
        <circle cx="30" cy="28" r="1.1" fill="#2b2b33" />
        <path d="M27 30.2 Q30 32.8 33 30.2" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  voltorb: (
    <>
      <g className="pk-body">
        <circle cx="32" cy="34" r="22" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M10 34 A22 22 0 0 1 54 34 Z" fill="#ee4b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="10.4" y="31" width="43.2" height="6" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="18.5,18.5 29.5,24 27,28 16.5,23.5" fill="#2b2b33" />
        <polygon points="45.5,18.5 34.5,24 37,28 47.5,23.5" fill="#2b2b33" />
        <circle cx="21" cy="22" r="1.4" fill="#f6f8fb" />
        <circle cx="43" cy="22" r="1.4" fill="#f6f8fb" />
      </g>
    </>
  ),

  /*
   * CINDERWYRM -- an original creature, drawn for this app.
   *
   * It is the one sprite in here with real detail, because it is the only one
   * flown across the whole viewport at 240px by PokeInferno; at that size the
   * flat fills the rest of the roster uses read as a cutout.
   *
   * Its own design: a long serpentine neck rather than a stocky one, a
   * three-point swept crest instead of paired horns, scalloped crimson wings
   * instead of flat membranes, and the fire running along its SPINE as a
   * ridge of flame rather than burning at the tail tip. Crimson, charcoal and
   * gold; the tail ends in a splayed fan, not a torch.
   *
   * ── Why this one is shaded and the others are not ──────────────────────
   *
   * It flies across a wall of fire, which means it is BACKLIT, and backlit is
   * the single biggest lever on whether something reads as real. So the body
   * runs dark at the bottom and hot at the top where the fire reaches it, and
   * every edge facing the flames carries a thin gold rim light. That rim is
   * doing most of the work -- a flat orange dragon over flames looks like a
   * sticker, and the same silhouette with a lit edge looks photographed.
   *
   * The wing membranes are semi-transparent so the fire shows through them,
   * which is what real backlit wings do and what no flat fill can fake.
   *
   * Built in depth order -- far wing, tail, far limbs, torso, spine fire,
   * near limbs, head, near wing -- so the near wing crosses in front of the
   * chest the way it does in flight.
   */
  cinderwyrm: (
    <>
      <defs>
        {/* Dark at the belly, hot along the back: lit from the fire below and
            the sky above, not flatly coloured. */}
        <linearGradient id="cw-body" x1="0.3" y1="1" x2="0.65" y2="0">
          <stop offset="0%" stopColor="#4a0d18" />
          <stop offset="38%" stopColor="#8e1b2c" />
          <stop offset="78%" stopColor="#c43145" />
          <stop offset="100%" stopColor="#e05a4e" />
        </linearGradient>

        <linearGradient id="cw-limb" x1="0" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#3d0a14" />
          <stop offset="60%" stopColor="#7d1624" />
          <stop offset="100%" stopColor="#a8293a" />
        </linearGradient>

        {/* Semi-transparent, so the wall of fire reads through the membrane. */}
        <linearGradient id="cw-wing-near" x1="0.1" y1="1" x2="0.8" y2="0">
          <stop offset="0%" stopColor="#8d1b2e" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#c0303f" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#ef7a52" stopOpacity="0.62" />
        </linearGradient>

        <linearGradient id="cw-wing-far" x1="0.1" y1="1" x2="0.8" y2="0">
          <stop offset="0%" stopColor="#3a0a16" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#7a1526" stopOpacity="0.72" />
        </linearGradient>

        <linearGradient id="cw-belly" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#1b1419" />
          <stop offset="70%" stopColor="#3a2b31" />
          <stop offset="100%" stopColor="#533d42" />
        </linearGradient>

        <linearGradient id="cw-gold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#a9742a" />
          <stop offset="55%" stopColor="#e8b43c" />
          <stop offset="100%" stopColor="#ffe9a8" />
        </linearGradient>

        <linearGradient id="cw-crest-fire" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff4d12" />
          <stop offset="45%" stopColor="#ffa52e" />
          <stop offset="100%" stopColor="#fff3c4" />
        </linearGradient>
      </defs>

      <g className="pk-wing-far">
        <path d="M30 30C25.5 17 17 9 6.5 10C7 19.5 11.5 28 21 34.5Z" fill="url(#cw-wing-far)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M24.5 27.5C19 21 12.5 15.5 7 12.5" fill="none" stroke="#20070d" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
        <path d="M22 31.5C17 26 11 21 6.5 18.5" fill="none" stroke="#20070d" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* Whip tail, ending in a splayed fan. */}
      <g className="pk-tail">
        <path d="M24 44.5C18 51 11 53 5 49.5C2.2 47.8 1 44.6 1.8 41.4L7 42.6C6.7 44.2 7.2 45.4 8.5 46.2C11.2 47.8 14.8 46.2 18.5 41.8Z" fill="url(#cw-limb)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        {/* Rim light along the underside, where the fire is. */}
        <path d="M5 49.5C2.2 47.8 1 44.6 1.8 41.4" fill="none" stroke="#ff9b4a" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
        <path d="M4.4 42L0.6 36.8M4.4 42L0.2 41.2M4.4 42L1.4 46.6" fill="none" stroke="url(#cw-gold)" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g className="pk-body">
        {/* Far limb, dropped back. */}
        <path d="M22 47.5C20.5 52 19.5 55.5 19.8 58" fill="none" stroke="#20070d" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M15.5 60.5C15.5 58.3 17.3 56.8 19.8 56.8C22.3 56.8 24 58.3 24 60.5Z" fill="#53101d" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />

        {/* Torso. */}
        <path d="M19 34.5C19 26.5 25 21.5 33 21.5C41.5 21.5 46.5 27.5 46.5 35.5C46.5 45 39.5 52 30.5 52C22.5 52 19 45.5 19 34.5Z" fill="url(#cw-body)" stroke="#20070d" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
        {/* The rim: a hot edge along the flank the fire is on. */}
        <path d="M46.2 38C45.6 45.5 39.2 52 30.5 52C26 52 22.8 50.4 21 47" fill="none" stroke="#ff9b4a" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
        <ellipse cx="31" cy="40.5" rx="7.8" ry="9" fill="url(#cw-belly)" stroke="#20070d" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M24.4 36.5H37.8M24.2 41H38.2M25.4 45.5H36.4" fill="none" stroke="#e8b43c" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" />

        {/* Near leg, forward, clawed. */}
        <path d="M33 50.5C32.5 54.5 32.2 57.5 32.8 59.5" fill="none" stroke="#20070d" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M27.8 61.8C27.8 59.4 29.9 57.8 32.9 57.8C35.9 57.8 38 59.4 38 61.8Z" fill="url(#cw-limb)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M29.4 61.8V63.4M32.9 61.8V63.6M36.4 61.8V63.4" fill="none" stroke="url(#cw-gold)" strokeWidth="1.4" strokeLinecap="round" />

        {/* Fore limb, reaching, clawed. */}
        <path d="M38 36.5C42 37.5 44.5 40 45.5 43.5" fill="none" stroke="#20070d" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M44 41.5C47 41.5 49 43.3 49 45.8C49 47.6 47.8 48.8 46 48.8C43.8 48.8 42.5 47 42.8 44.5Z" fill="url(#cw-limb)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M48.4 46.6L50.8 48.6M46.6 48.6L48.2 51M44.4 48.8L45 51.4" fill="none" stroke="url(#cw-gold)" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/*
       * The signature: fire along the spine, not at the tail. Its own class so
       * the CSS can flicker it independently of the wing beat.
       */}
      <g className="pk-crest-fire">
        <path d="M22.5 29.5C21.6 26.4 22.4 23.8 24.6 21.4C24.3 24 25 25.8 26.4 27.2Z" fill="url(#cw-crest-fire)" stroke="#8c2a00" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M28 25.8C27 22.2 28 19.2 30.6 16.4C30.2 19.4 31 21.6 32.6 23.2Z" fill="url(#cw-crest-fire)" stroke="#8c2a00" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M34.4 24.4C33.6 21.4 34.4 18.9 36.6 16.6C36.3 19 37 20.8 38.3 22.1Z" fill="url(#cw-crest-fire)" stroke="#8c2a00" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
      </g>

      <g className="pk-head">
        {/* Long serpentine neck into an arched jaw. */}
        <path d="M36 27.5C35.6 20.5 39.5 14.5 46.5 13C52.8 11.6 58 14 59.2 18.4C60.2 22 58.2 25.2 54.4 26.6L41 31.5Z" fill="url(#cw-body)" stroke="#20070d" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
        {/* Narrow snout. */}
        <path d="M55.5 16.2C60 15.6 63.3 16.6 63.7 18.7C64.1 20.8 61.4 22.5 57 23.2Z" fill="url(#cw-body)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="61.7" cy="18.4" r="0.85" fill="#20070d" />
        {/* Open jaw — the frame the breath leaves from, lit from inside. */}
        <path d="M55.2 23C58.7 22.8 61.6 24 62.2 25.9C62.8 28 60.1 29.6 56 29.4C52.5 29.2 50.8 27.2 51.3 25.3Z" fill="#2e0710" stroke="#20070d" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M56.6 24.2C59.4 24.2 61.2 25.2 61.4 26.4C61.6 27.6 59.8 28.2 57.4 28.1C55.4 28 54.6 27 54.9 26Z" fill="#ff7a1f" opacity="0.8" />
        <path d="M54 23.5L55.2 26M57.6 23.5L58.4 26.1M60.2 24.5L60.6 26.8" fill="none" stroke="#fff3c4" strokeWidth="1.1" strokeLinecap="round" />
        {/* Three-point swept crest, gold. */}
        <path d="M45.6 13.4L38.6 7.8" fill="none" stroke="#20070d" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M45.6 13.4L38.6 7.8" fill="none" stroke="url(#cw-gold)" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M49 12.6L44.4 4.6" fill="none" stroke="#20070d" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M49 12.6L44.4 4.6" fill="none" stroke="url(#cw-gold)" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M52.6 12.8L50.8 4.4" fill="none" stroke="#20070d" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M52.6 12.8L50.8 4.4" fill="none" stroke="url(#cw-gold)" strokeWidth="1.3" strokeLinecap="round" />
        {/* Rim light down the jawline. */}
        <path d="M59.2 18.4C60.2 22 58.2 25.2 54.4 26.6" fill="none" stroke="#ffb45e" strokeWidth="1.1" strokeLinecap="round" opacity="0.9" />
        {/* Narrowed eye, catching the fire. */}
        <path d="M47.4 18C49 16.8 51.3 17 52.5 18.4C51.3 20 48.8 20.2 47.4 19Z" fill="#160409" />
        <circle cx="50.2" cy="18.3" r="0.95" fill="#ffc83c" />
        <circle cx="50.6" cy="17.9" r="0.35" fill="#fff8e0" />
      </g>

      <g className="pk-wing-near">
        {/* Scalloped trailing edge — three notches, not a straight hypotenuse. */}
        <path d="M33 28C38.5 11 51 2 63 4C62.6 9.4 60.6 14.4 57.4 19C58.8 20.6 58.4 22.4 56.2 23.2C55.2 25 53.8 26.6 52 28.2C53 30 52.2 31.8 50 32.6C48.2 34 46.2 35.2 44 36.2Z" fill="url(#cw-wing-near)" stroke="#20070d" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M59 5.5C54 13.5 48.5 21.5 42.5 29.5" fill="none" stroke="#20070d" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
        <path d="M52.5 5C49 13 44.5 20.5 38.5 28.5" fill="none" stroke="#20070d" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
        <path d="M45.5 6C43 13 39.5 20.5 35 28" fill="none" stroke="#20070d" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
        {/* Gold leading edge, and the lit scalloped underside. */}
        <path d="M33 28C38.5 11 51 2 63 4" fill="none" stroke="url(#cw-gold)" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M57.4 19C58.8 20.6 58.4 22.4 56.2 23.2C55.2 25 53.8 26.6 52 28.2C53 30 52.2 31.8 50 32.6C48.2 34 46.2 35.2 44 36.2" fill="none" stroke="#ff9b4a" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
        <path d="M63 4L63.8 0.8" fill="none" stroke="#20070d" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </>
  ),

  vulpix: (
    <>
      <g className="pk-body">
        <ellipse cx="20" cy="52.5" rx="5.2" ry="3.2" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="31" cy="53" rx="5.2" ry="3.2" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="26" cy="44" rx="12" ry="9.5" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="24" cy="46.5" rx="7" ry="5" fill="#f6e6cd" />
      </g>
      <g className="pk-tail">
        <path d="M36 41 Q48 39 50 30 Q51 24 45.5 23 Q48.5 29.5 43 33.5 Q39.5 36 35.5 37 Z" fill="#d9875b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M37 45 Q50 45 54 38 Q56.5 32.5 51 30.5 Q53 37 46.5 40.5 Q42 42.5 36.5 42 Z" fill="#e8a070" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M36 49 Q47 53 53 49 Q57 45.5 53.5 41.5 Q53.5 47 46.5 49 Q41 50.5 35.5 47.5 Z" fill="#d9875b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="12.5,21 8.5,9.5 19,16.5" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="31,20 35.5,8.5 36.5,20" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="22" cy="29.5" rx="12.5" ry="11" fill="#e8c9a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M14 21.5 Q17 12.5 24 14 Q20.5 17 21.5 22 Z M22.5 20 Q27 12 32.5 15 Q28 17.5 28.5 21.5 Z" fill="#d9875b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="16.5" cy="30.5" rx="2.6" ry="3.3" fill="#2b2b33" />
        <ellipse cx="27.5" cy="30.5" rx="2.6" ry="3.3" fill="#2b2b33" />
        <circle cx="15.5" cy="29.2" r="1" fill="#f6e6cd" />
        <circle cx="26.5" cy="29.2" r="1" fill="#f6e6cd" />
        <circle cx="22" cy="35.5" r="1.6" fill="#2b2b33" />
        <path d="M18.5 38.5 Q22 41.5 25.5 38.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  diglett: (
    <>
      <g className="pk-body">
        <ellipse cx="32" cy="49" rx="21" ry="8.5" fill="#6b4f33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <circle cx="12" cy="53" r="3.4" fill="#8a6a4a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="52.5" cy="52" r="3" fill="#8a6a4a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="21" cy="57" r="2.2" fill="#6b4f33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M22 48 Q19.5 22 32 20.5 Q44.5 22 42 48 Z" fill="#a97a52" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="26.5" cy="31" rx="3.2" ry="4.2" fill="#2b2b33" />
        <ellipse cx="37.5" cy="31" rx="3.2" ry="4.2" fill="#2b2b33" />
        <circle cx="25.4" cy="29.4" r="1.1" fill="#f6e6cd" />
        <circle cx="36.4" cy="29.4" r="1.1" fill="#f6e6cd" />
        <ellipse cx="32" cy="39.5" rx="5" ry="3.6" fill="#f090a0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M11.5 47.5 Q32 43 52.5 47.5 Q52.5 57.5 32 57.5 Q11.5 57.5 11.5 47.5 Z" fill="#7a5c3e" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="49.5" rx="11" ry="2.6" fill="#8a6a4a" />
      </g>
    </>
  ),

  staryu: (
    <>
      <g className="pk-body">
        <polygon points="32,8 37.9,23.9 54.8,24.6 41.5,35.1 46.1,51.4 32,42 17.9,51.4 22.5,35.1 9.2,24.6 26.1,23.9" fill="#d9b878" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="32,13 35.2,22.6 26.8,22.6" fill="#e8cc9a" />
      </g>
      <g className="pk-tail">
        <polygon points="47.5,28 51,25.5 49.5,29.5" fill="#edd6a4" stroke="#2b2b33" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="16.5,28 13,25.5 14.5,29.5" fill="#edd6a4" stroke="#2b2b33" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <circle cx="32" cy="32" r="9" fill="#efe0b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="32" cy="32" r="5.4" fill="#ee4b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="30.2" cy="30.2" r="1.7" fill="#ffb3b3" />
      </g>
    </>
  ),

  togepi: (
    <>
      <g className="pk-body">
        <path d="M15 46 L18.5 38 L23 44 L27 36.5 L32 43 L37 36.5 L41 44 L45.5 38 L49 46 Q49 56.5 32 56.5 Q15 56.5 15 46 Z" fill="#f7f0dd" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="23,50 27,45.5 31,50" fill="#ee4b4b" />
        <polygon points="36,51.5 40,47 44,51.5" fill="#5b8fd9" />
      </g>
      <g className="pk-tail">
        <ellipse cx="13" cy="41" rx="4.6" ry="3.4" fill="#f7f0dd" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="51" cy="41" rx="4.6" ry="3.4" fill="#f7f0dd" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M24 12.5 L27.5 19.5 L20.5 19.5 Z M32 8.5 L36 17 L28 17 Z M40 12.5 L43.5 19.5 L36.5 19.5 Z" fill="#f7f0dd" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="30" rx="15.5" ry="14" fill="#faf4e4" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M22 29.5 Q25.5 25 29 29.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M35 29.5 Q38.5 25 42 29.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="21" cy="35" rx="3.2" ry="2.1" fill="#f6b9c6" />
        <ellipse cx="43" cy="35" rx="3.2" ry="2.1" fill="#f6b9c6" />
        <path d="M28 35 Q32 39.5 36 35" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  cubone: (
    <>
      <g className="pk-body">
        <ellipse cx="24" cy="53.5" rx="5.4" ry="3.2" fill="#c9a06b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="35" cy="53.5" rx="5.4" ry="3.2" fill="#c9a06b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="29" cy="44" rx="11.5" ry="9.5" fill="#c9a06b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="28" cy="46" rx="7" ry="5.6" fill="#e3c498" />
      </g>
      <g className="pk-tail">
        <path d="M39.5 44 Q45 43 46.5 37.5" fill="none" stroke="#c9a06b" strokeWidth="5" strokeLinecap="round" />
        <rect x="44.6" y="22" width="5.6" height="15" fill="#f2ece0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="44.8" cy="21.5" r="3.7" fill="#f2ece0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="50" cy="21.5" r="3.7" fill="#f2ece0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="44.8" cy="37.5" r="3.7" fill="#f2ece0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="50" cy="37.5" r="3.7" fill="#f2ece0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M16 24 Q16 11 29 11 Q42 11 42 24 Q42 33 36 36 Q29 38 22 36 Q16 33 16 24 Z" fill="#efe8d8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="29,4.5 33,13 25,13" fill="#efe8d8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="23" cy="24" rx="4.2" ry="4.8" fill="#2b2b33" />
        <ellipse cx="35" cy="24" rx="4.2" ry="4.8" fill="#2b2b33" />
        <circle cx="23.5" cy="24.5" r="1.7" fill="#ffd93b" />
        <circle cx="35.5" cy="24.5" r="1.7" fill="#ffd93b" />
        <path d="M24 33 L34 33" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  geodude: (
    <>
      <g className="pk-body">
        <path d="M32 13 L44 17.5 L51 29 L48 42 L37 49 L24 48.5 L15 40 L15 27 L22 17 Z" fill="#9aa3ad" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="21" rx="3.4" ry="2.2" fill="#848d96" />
        <ellipse cx="43" cy="40" rx="3.8" ry="2.4" fill="#848d96" />
        <ellipse cx="20" cy="36" rx="2.6" ry="1.8" fill="#848d96" />
      </g>
      <g className="pk-tail">
        <path d="M17 32 Q12 30 10 27" fill="none" stroke="#2b2b33" strokeWidth="3" strokeLinecap="round" />
        <path d="M48 32 Q53 30 55 27" fill="none" stroke="#2b2b33" strokeWidth="3" strokeLinecap="round" />
        <circle cx="9" cy="24" r="5.5" fill="#9aa3ad" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="55" cy="24" r="5.5" fill="#9aa3ad" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M6 24.5 L12 24.5 M6.5 21.5 L11.5 21.5" fill="none" stroke="#2b2b33" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M52 24.5 L58 24.5 M52.5 21.5 L57.5 21.5" fill="none" stroke="#2b2b33" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M20 25 L28 29" fill="none" stroke="#2b2b33" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M44 25 L36 29" fill="none" stroke="#2b2b33" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="25" cy="33" rx="4.4" ry="4" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="39" cy="33" rx="4.4" ry="4" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="25.8" cy="33.6" r="1.9" fill="#2b2b33" />
        <circle cx="38.2" cy="33.6" r="1.9" fill="#2b2b33" />
        <path d="M24 41 Q32 47 40 41" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  zubat: (
    <>
      <g className="pk-body">
        <ellipse cx="32" cy="43" rx="8.5" ry="7" fill="#7b8ad1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M28 49.5 L26.5 54 M32 50.5 L32 55 M36 49.5 L37.5 54" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M24 32 Q13 23 7 30 Q11.5 32 10 38.5 Q17 37 24 41 Z" fill="#8a97d9" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M40 32 Q51 23 57 30 Q52.5 32 54 38.5 Q47 37 40 41 Z" fill="#8a97d9" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M23 35.5 Q15.5 30.5 11 33" fill="none" stroke="#6b5ba8" strokeWidth="2" strokeLinecap="round" />
        <path d="M41 35.5 Q48.5 30.5 53 33" fill="none" stroke="#6b5ba8" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <polygon points="23.5,21 19,5.5 30,17" fill="#7b8ad1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="40.5,21 45,5.5 34,17" fill="#7b8ad1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="24.5,18.5 22.5,10.5 28,16.5" fill="#9a6fc0" />
        <polygon points="39.5,18.5 41.5,10.5 36,16.5" fill="#9a6fc0" />
        <ellipse cx="32" cy="28.5" rx="12" ry="10.5" fill="#7b8ad1" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M24.5 29 Q32 38.5 39.5 29 Q32 33 24.5 29 Z" fill="#2b2b33" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="27,30.5 29,34.5 31,30.5" fill="#f6f8fb" />
        <polygon points="33,30.5 35,34.5 37,30.5" fill="#f6f8fb" />
      </g>
    </>
  ),

  slowpoke: (
    <>
      <g className="pk-body">
        <ellipse cx="23" cy="53" rx="5" ry="3.2" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="37" cy="53.5" rx="5" ry="3.2" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="44" rx="15" ry="10" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="31" cy="46.5" rx="9" ry="5.5" fill="#f8c8d4" />
      </g>
      <g className="pk-tail">
        <path d="M45 42 Q55.5 40 56.5 31 Q57 25 51.5 24" fill="none" stroke="#2b2b33" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M45 42 Q55.5 40 56.5 31 Q57 25 51.5 24" fill="none" stroke="#f2a7b8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="51" cy="24" r="3.6" fill="#f7e9d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <ellipse cx="15.5" cy="24.5" rx="4.6" ry="3.2" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-32 15.5 24.5)" />
        <ellipse cx="32" cy="23.5" rx="4.6" ry="3.2" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" transform="rotate(26 32 23.5)" />
        <ellipse cx="24.5" cy="33" rx="13.5" ry="11" fill="#f2a7b8" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="16" cy="39" rx="8" ry="5.6" fill="#f7ddd0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="12.8" cy="37.6" r="1.3" fill="#2b2b33" />
        <circle cx="18.2" cy="37.6" r="1.3" fill="#2b2b33" />
        <path d="M12.5 41.5 Q16 43.5 19.5 41.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M19 30.5 Q22 28 25 30.5" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M28.5 30 Q31.5 27.5 34.5 30" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  caterpie: (
    <>
      <g className="pk-body">
        <circle cx="45" cy="45" r="9" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="36" cy="46.5" r="9" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="27" cy="46" r="8.5" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="32" cy="53.5" rx="3" ry="2" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="41" cy="53" rx="3" ry="2" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <circle cx="52" cy="40.5" r="6.5" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="55,35.5 58,32 56.5,37.5" fill="#ffd93b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M17 27.5 Q15 20 11.5 16.5" fill="none" stroke="#2b2b33" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="10.5" cy="14.5" r="4" fill="#ee4b4b" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="18" cy="38" r="12" fill="#8fd97a" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="13" cy="36" r="4.6" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="24" cy="35" r="4.6" fill="#f6f8fb" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="13.6" cy="36.6" r="2.1" fill="#2b2b33" />
        <circle cx="24.6" cy="35.6" r="2.1" fill="#2b2b33" />
        <path d="M14 44 Q18.5 47 23 44" fill="none" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </>
  ),

  lapras: (
    <>
      <g className="pk-body">
        <ellipse cx="33" cy="46" rx="20" ry="10" fill="#7fb8e0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M15 46 Q17 31 33 30 Q49 31 51 46 Z" fill="#9aa3ad" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="24" cy="39.5" r="3" fill="#848d96" />
        <circle cx="33" cy="36.5" r="3.2" fill="#848d96" />
        <circle cx="42" cy="39.5" r="3" fill="#848d96" />
        <ellipse cx="20" cy="51.5" rx="6" ry="3.4" fill="#9fd0ec" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-tail">
        <path d="M51 48 Q57.5 45 58.5 50.5 Q54.5 53 50 51.5 Z" fill="#7fb8e0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className="pk-head">
        <path d="M24 40 Q20 27 24 17 Q27 10.5 33 12 Q38 14 35.5 20.5 Q31 28 31 41 Z" fill="#7fb8e0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="31" cy="14.5" rx="9.5" ry="7.5" fill="#7fb8e0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <polygon points="31,5 34,11.5 28,11.5" fill="#f0e4d0" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M38 13 Q43.5 11 43 16 Q40 17.5 37.5 16 Z" fill="#9fd0ec" stroke="#2b2b33" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="28" cy="14" r="1.9" fill="#2b2b33" />
        <circle cx="28.7" cy="13.3" r="0.8" fill="#f6f8fb" />
        <path d="M24 18 Q26.5 20 29 18" fill="none" stroke="#2b2b33" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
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
  charmander: { embers: true },
  bulbasaur: {},
  squirtle: {},
  eevee: {},
  snorlax: {},
  jigglypuff: { behaviour: 'pk-jiggles', notes: true },
  psyduck: { behaviour: 'pk-confused', sweat: true },
  meowth: { gleam: true },
  gengar: { behaviour: 'pk-phases', floats: true },
  magikarp: { behaviour: 'pk-flops' },
  ditto: { behaviour: 'pk-wobbles' },
  mew: { behaviour: 'pk-floats', floats: true, sparkle: true },
  voltorb: { behaviour: 'pk-rolls', sparks: true },
  cinderwyrm: { behaviour: 'pk-soars', embers: true },
  vulpix: { behaviour: 'pk-struts', embers: true },
  diglett: { behaviour: 'pk-burrows', dust: true },
  staryu: { behaviour: 'pk-spins', gleam: true },
  togepi: { behaviour: 'pk-jiggles', sparkle: true },
  cubone: { behaviour: 'pk-bonks' },
  geodude: { behaviour: 'pk-flexes', dust: true },
  zubat: { behaviour: 'pk-flutters', floats: true },
  slowpoke: { behaviour: 'pk-dozes', drowsy: true },
  caterpie: { behaviour: 'pk-inches' },
  lapras: { behaviour: 'pk-bobs', floats: true, ripples: true },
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

      {traits.embers ? (
        <span className="pk-fx pk-embers" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}

      {traits.sparkle ? (
        <span className="pk-fx pk-sparkle" aria-hidden="true">
          <i>✦</i>
          <i>✧</i>
          <i>✦</i>
        </span>
      ) : null}

      {/* Kicked up from the ground, so it sits at the foot of the sprite. */}
      {traits.dust ? (
        <span className="pk-fx pk-dust" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}

      {traits.ripples ? (
        <span className="pk-fx pk-ripples" aria-hidden="true">
          <i />
          <i />
        </span>
      ) : null}

      {/*
        Deliberately NOT the .pk-zzz the empty-state scene draws by hand for
        Snorlax: that one is positioned against the scene, this one against the
        sprite. Two names beat one name that has to mean both.
      */}
      {traits.drowsy ? (
        <span className="pk-fx pk-drowsy" aria-hidden="true">
          <i>z</i>
          <i>z</i>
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
