'use client';

/**
 * PokeSwitch — the transition played when Poké mode is turned on or off.
 *
 * A coloured band wipes across the window with a stampede of creatures riding
 * it and a Poké Ball spinning at the centre. The theme attribute is flipped by
 * PokeToggle at the moment the band covers the screen, so the console is never
 * seen changing: it goes in one way and comes out the other.
 *
 * ── Why this one is NOT gated on `data-poke` ──────────────────────────────
 *
 * Everything else in the theme only draws while the attribute says `on`. This
 * cannot: half of its job is covering the switch to `off`, and a CSS gate
 * would make it vanish mid-wipe at exactly the moment it is needed. It is
 * mounted only while a switch is in flight and unmounted a beat later, so the
 * "off" console is not left carrying a themed element.
 *
 * It renders into <body> through a portal rather than where it is written: it
 * is `position: fixed`, and a fixed element inside a transformed ancestor
 * positions against that ancestor instead of the viewport. The topbar does not
 * transform today, but a hover lift added to it later would quietly clip this
 * to a 44px strip and the cause would not be obvious.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Pokemon from './Pokemon';
import PokeBall from './PokeBall';

/**
 * Who runs across. Staggered so they arrive as a crowd rather than a rank,
 * and sized large — this is the one moment the creatures are the subject
 * rather than the scenery.
 */
const RUNNERS = [
  { name: 'pikachu', lane: '16%', size: 52, delay: '0.02s' },
  { name: 'charmander', lane: '31%', size: 46, delay: '0.14s' },
  { name: 'squirtle', lane: '47%', size: 48, delay: '0.06s' },
  { name: 'bulbasaur', lane: '63%', size: 46, delay: '0.19s' },
  { name: 'eevee', lane: '77%', size: 44, delay: '0.1s' },
  { name: 'jigglypuff', lane: '24%', size: 38, delay: '0.26s' },
  { name: 'vulpix', lane: '55%', size: 42, delay: '0.22s' },
  { name: 'togepi', lane: '85%', size: 36, delay: '0.3s' },
  { name: 'zubat', lane: '9%', size: 36, delay: '0.17s' },
  { name: 'staryu', lane: '69%', size: 38, delay: '0.34s' },
];

export default function PokeSwitch({ turningOn = true }) {
  // Portals need a DOM to aim at, which does not exist during the server
  // render. Mounting in an effect is what makes this safe in an app-router
  // client component.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  if (!ready) return null;

  return createPortal(
    <div
      className={`pk-switch${turningOn ? '' : ' pk-switch-out'}`}
      aria-hidden="true"
    >
      <span className="pk-switch-wipe" />

      <span className="pk-switch-cast">
        {RUNNERS.map((who) => (
          <span
            key={who.name}
            style={{ '--pk-lane': who.lane, '--pk-delay': who.delay }}
          >
            <span className="pk-switch-bob">
              <Pokemon name={who.name} size={who.size} idle />
            </span>
          </span>
        ))}
      </span>

      <span className="pk-switch-core">
        <PokeBall size={72} />
      </span>
    </div>,
    document.body
  );
}
