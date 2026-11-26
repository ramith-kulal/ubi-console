'use client';

/**
 * PokeStrip — the patch of grass at the bottom of the sidebar, with one
 * creature walking it.
 *
 * It is a button rather than a decorative div: clicking it cycles to the next
 * species, which is the whole interaction, and a thing you can click has to be
 * reachable from the keyboard and has to say what it is. The label beside it
 * names the current one, so the sprite is never the only thing carrying that.
 *
 * Which creature starts is fixed, not random. A random pick would differ
 * between the server render and the client one and trip hydration, and the
 * console would quietly log a mismatch on every load for the sake of a joke.
 */

import { useState } from 'react';
import Pokemon, { PokemonFx, SPECIES, speciesLabel, traitsFor } from './Pokemon';

export default function PokeStrip() {
  const [index, setIndex] = useState(0);
  const species = SPECIES[index % SPECIES.length];
  const label = speciesLabel(species);
  const traits = traitsFor(species);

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
          {/*
            A creature that hovers must not also trot: the trot is a ground
            contact cue, and something floating that bounces on an invisible
            floor looks broken rather than airborne.
          */}
          <span className={traits.floats ? undefined : 'pk-walker-bob'}>
            <Pokemon name={species} size={27} idle />
            <PokemonFx name={species} />
          </span>
        </span>

        {/*
          Keyed on the index so React replaces the element on every change and
          the flash replays. Restarting a CSS animation on a surviving element
          otherwise needs a forced reflow; a key is the honest version.
        */}
        <span className="pk-evolve" key={index} aria-hidden="true" />
      </button>

      <span className="pk-strip-label">{label}</span>
    </div>
  );
}
