/**
 * PokeBall — the themed marker used as a bullet, a spinner and a success cue.
 *
 * Drawn in CSS rather than shipped as an image or an SVG sprite: it has to sit
 * inline with 11px nav text and with a 12.5px button label, and a background
 * built from the size variable scales cleanly at every one of those sizes
 * without a second asset or a blurry upscale.
 *
 * With Poké mode off it collapses to a plain dot (see globals.css), so every
 * caller can render one unconditionally and nothing has to branch on the theme.
 */
export default function PokeBall({ size = 14, spin = false, wiggle = false, className = '' }) {
  const classes = [
    'pokeball',
    spin ? 'pokeball-spin' : '',
    wiggle ? 'pokeball-wiggle' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Decoration only — never the sole carrier of a state, so it stays out of the
  // accessibility tree and the text beside it does the telling.
  return <span className={classes} style={{ '--pb-size': `${size}px` }} aria-hidden="true" />;
}
