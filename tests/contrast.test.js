/**
 * contrast.test.js — the palette has to stay readable.
 *
 * Colour is the one part of this UI that is easy to change and impossible to
 * eyeball. A token nudged half a shade to "look better" can drop a label from
 * 4.6:1 to 4.2:1, which nobody notices in review and everybody notices at
 * 3pm on a laptop in a bright room. So the ratios are asserted, not trusted.
 *
 * Four palettes ship: the base theme and the Poke skin, each light and dark.
 * All four are checked, because the skin is a real mode people work in, not
 * a decoration — and it was the one that had never been measured.
 *
 * What is checked, and why that threshold:
 *   - text on every surface it can land on          4.5:1  (WCAG 1.4.3, AA)
 *   - a semantic ink on its own tint (.tag/.callout) 4.5:1  (same, and this
 *     pair is the easy one to miss: both halves move when either token moves)
 *   - --border-strong, which is what draws a control 3.0:1  (WCAG 1.4.11)
 *   - --focus, same reason                           3.0:1
 *   - a white button label on its solid fill         4.5:1
 *
 * --bg-active is deliberately NOT in the surface list: it is used by exactly
 * one rule, a pressed button, and nothing tinted composites over it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from './harness.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const GLOBALS = fs.readFileSync(path.join(ROOT, 'app/globals.css'), 'utf8');
const POKE = fs.readFileSync(path.join(ROOT, 'app/poke-theme.css'), 'utf8');

/** Relative luminance, per the WCAG definition. */
function luminance(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const chan = (v) => {
    const c = parseInt(v, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * chan(h.slice(0, 2)) +
    0.7152 * chan(h.slice(2, 4)) +
    0.0722 * chan(h.slice(4, 6))
  );
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** What an rgba() tint actually resolves to once it is painted on a surface. */
function flatten(hex, alpha, surface) {
  const px = (s, i) => parseInt(s.replace('#', '').slice(i, i + 2), 16);
  const mix = (i) =>
    Math.round(px(hex, i) * alpha + px(surface, i) * (1 - alpha));
  return (
    '#' +
    [0, 2, 4]
      .map((i) => mix(i).toString(16).padStart(2, '0'))
      .join('')
  );
}

/** Pull the custom properties out of one declaration block. */
function tokensIn(css, selector) {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`selector not found: ${selector}`);
  let i = css.indexOf('{', start);
  let depth = 0;
  const open = i;
  for (; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}' && (depth -= 1) === 0) break;
  }
  const out = {};
  for (const m of css.slice(open, i).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

function parseRgba(value) {
  const m = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\s*\)$/.exec(value || '');
  if (!m) return null;
  const hex =
    '#' +
    [1, 2, 3]
      .map((i) => Number(m[i]).toString(16).padStart(2, '0'))
      .join('');
  return { hex, alpha: Number(m[4]) };
}

const LIGHT_MEDIA = '@media (prefers-color-scheme: light) {';
const POKE_ROOT = "html[data-poke='on'] {";

const base = tokensIn(GLOBALS, ':root {');
const PALETTES = {
  'base dark': base,
  'base light': { ...base, ...tokensIn(GLOBALS, LIGHT_MEDIA) },
  'poke dark': { ...base, ...tokensIn(POKE, POKE_ROOT) },
  'poke light': {
    ...base,
    ...tokensIn(GLOBALS, LIGHT_MEDIA),
    ...tokensIn(POKE, POKE_ROOT),
    ...tokensIn(POKE, LIGHT_MEDIA),
  },
};

const SURFACES = ['--bg', '--bg-raised', '--bg-inset', '--bg-hover'];
const TEXT = ['--text', '--text-dim', '--text-faint'];
const SEMANTIC = ['--accent', '--ok', '--warn', '--danger'];

/** Round down to 2dp so the message shows the real number, not 4.499999. */
const show = (n) => Math.floor(n * 100) / 100;

for (const [name, palette] of Object.entries(PALETTES)) {
  const surfaces = SURFACES.map((key) => palette[key]);

  describe(`palette: ${name}`, () => {
    it('reads at AA on every surface the text can land on', () => {
      for (const key of TEXT) {
        for (const [i, surface] of surfaces.entries()) {
          const ratio = contrast(palette[key], surface);
          if (ratio < 4.5) {
            throw new Error(
              `${key} (${palette[key]}) on ${SURFACES[i]} (${surface}) is ${show(ratio)}:1, needs 4.5`
            );
          }
        }
      }
      expect(TEXT.length).toBe(3);
    });

    it('keeps each semantic ink legible on its own tint', () => {
      for (const key of SEMANTIC) {
        const tint = parseRgba(palette[`${key}-bg`]);
        if (!tint) throw new Error(`${key}-bg is not an rgba() tint`);
        for (const [i, surface] of surfaces.entries()) {
          const painted = flatten(tint.hex, tint.alpha, surface);
          const ratio = contrast(palette[key], painted);
          if (ratio < 4.5) {
            throw new Error(
              `${key} (${palette[key]}) on ${key}-bg over ${SURFACES[i]} ` +
                `= ${painted}, ${show(ratio)}:1, needs 4.5`
            );
          }
        }
      }
      expect(SEMANTIC.length).toBe(4);
    });

    it('draws controls and the focus ring at 3:1', () => {
      for (const key of ['--border-strong', '--focus']) {
        // Only the three surfaces a control is actually drawn on; --bg-hover
        // is a row state, not something a button sits inside.
        for (const [i, surface] of surfaces.slice(0, 3).entries()) {
          const ratio = contrast(palette[key], surface);
          if (ratio < 3) {
            throw new Error(
              `${key} (${palette[key]}) on ${SURFACES[i]} (${surface}) is ${show(ratio)}:1, needs 3.0`
            );
          }
        }
      }
      expect(true).toBeTruthy();
    });

    it('carries a white label on every solid button fill', () => {
      // --accent is the text blue and is far too light to fill a button; that
      // is why --accent-solid exists. This is the assertion that keeps anyone
      // from collapsing the two back into one token.
      for (const key of ['--accent-solid', '--danger-strong']) {
        const fill = palette[key];
        const ratio = contrast('#ffffff', fill);
        if (ratio < 4.5) {
          throw new Error(
            `white on ${key} (${fill}) is ${show(ratio)}:1, needs 4.5`
          );
        }
      }
      expect(true).toBeTruthy();
    });
  });
}
