'use client';

/**
 * PokeStrip — the patch of grass at the bottom of the sidebar, with one
 * creature walking it, a line of chatter when you poke it, and a trainer tip
 * underneath that rotates on its own.
 *
 * It is a button rather than a decorative div: clicking it cycles to the next
 * species, which is the whole interaction, and a thing you can click has to be
 * reachable from the keyboard and has to say what it is. The label beside it
 * names the current one, so the sprite is never the only thing carrying that.
 *
 * ── Hydration ─────────────────────────────────────────────────────────────
 *
 * Which creature starts, and which tip shows first, are both fixed rather than
 * random. A random pick would differ between the server render and the client
 * one and trip hydration, and the console would quietly log a mismatch on
 * every load for the sake of a joke. The tip only starts rotating in an
 * effect, which is client-only and therefore safe; the chatter is picked in a
 * click handler, which is client-only for the same reason.
 */

import { useEffect, useState } from 'react';
import Pokemon, { PokemonFx, SPECIES, speciesLabel, traitsFor } from './Pokemon';
import { MUTTERS, TRAINER_TIPS, pickFrom } from '../poke-copy';

/** How long a line of chatter stays up, and how long a tip holds. */
const SAY_MS = 3400;
const TIP_MS = 13000;

export default function PokeStrip() {
  const [index, setIndex] = useState(0);
  const [said, setSaid] = useState(null);
  const [tip, setTip] = useState(0);

  const species = SPECIES[index % SPECIES.length];
  const label = speciesLabel(species);
  const traits = traitsFor(species);

  // Rotates for as long as the sidebar is mounted, which is the whole session.
  useEffect(() => {
    const timer = setInterval(() => setTip((n) => n + 1), TIP_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!said) return undefined;
    const timer = setTimeout(() => setSaid(null), SAY_MS);
    return () => clearTimeout(timer);
  }, [said]);

  function poke() {
    const next = index + 1;
    setIndex(next);
    // Seeded on the creature AND the click count, so it does not repeat itself
    // while you keep clicking. Date.now() is only the replay key.
    setSaid({
      id: Date.now(),
      text: pickFrom(MUTTERS, `${SPECIES[next % SPECIES.length]}:${next}`),
    });
  }

  return (
    <>
      {/*
        Outside .pk-strip, not inside it: the strip is 46px tall with
        `overflow: hidden` so the grass can be cut off at its edges, and a
        bubble in there would be clipped to a sliver.

        Decoration, so it is aria-hidden: the button already announces which
        creature is there, and a screen reader reading "It used Tackle" out of
        nowhere is noise rather than information.
      */}
      {said ? (
        <div className="pk-say" key={said.id} aria-hidden="true">
          {said.text}
        </div>
      ) : null}

      <div className="pk-strip">
        <div className="pk-grass" aria-hidden="true" />

        <button
          type="button"
          className="pk-walker pk-zap"
          onClick={poke}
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

      {/*
        Keyed so each tip fades in rather than swapping text in place. Every one
        of these is a joke and none of them is an instruction — see the header
        in poke-copy.js for why that line matters.
      */}
      <div className="pk-tip" key={tip} aria-hidden="true">
        {pickFrom(TRAINER_TIPS, `tip:${tip}`)}
      </div>
    </>
  );
}
