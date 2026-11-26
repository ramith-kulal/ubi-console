'use client';

/**
 * PokeStrip — the patch of grass at the bottom of the sidebar, with one
 * creature walking it.
 *
 * It is a button rather than a decorative div: clicking cycles to the next
 * species, which is the whole interaction, and a thing you can click has to be
 * reachable from the keyboard and has to say what it is. The label beside it
 * names the current one, so the sprite is never the only thing carrying that.
 *
 * Which creature starts is fixed, not random. A random pick would differ
 * between the server render and the client one and trip hydration, and the
 * console would quietly log a mismatch every load for the sake of a joke.
 */

import { useState } from 'react';
import Pokemon, { SPECIES, speciesLabel } from './Pokemon';

export default function PokeStrip() {
  const [index, setIndex] = useState(0);
  const species = SPECIES[index % SPECIES.length];
  const label = speciesLabel(species);

  return (
    <div className="pk-strip">
      <div className="pk-grass" aria-hidden="true" />

      <button
        type="button"
        className="pk-walker pk-zap"
        onClick={() => setIndex((n) => n + 1)}
        title={`A wild ${label} — click to find another`}
        aria-label={`A wild ${label}. Click to show the next one.`}
      >
        <span className="pk-walker-flip">
          <span className="pk-walker-bob">
            <Pokemon name={species} size={27} idle />
          </span>
        </span>
        {species === 'pikachu' ? (
          <span className="pk-sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </button>

      <span className="pk-strip-label">{label}</span>
    </div>
  );
}
