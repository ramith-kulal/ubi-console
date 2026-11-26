'use client';

/**
 * usePokeMode — is the Poké skin on, for the few places that need it in JS?
 *
 * Almost everything about the theme is CSS reacting to `data-poke` on <html>,
 * which needs no hook at all. This exists for the one thing CSS cannot do:
 * swap a *string*. Rendering both the plain and the playful wording and hiding
 * one with CSS would put both into the accessibility tree, so a screen reader
 * would read every empty state twice.
 *
 * It starts false — on the server and on the first client render alike — and
 * only flips in an effect. Reading the attribute during render would be a
 * hydration mismatch on every load for anyone whose saved choice differs from
 * the server's guess. The cost is that the plain wording is what renders for
 * one frame, which nobody will ever see.
 *
 * The observer is what makes the topbar toggle switch the wording live instead
 * of only on the next navigation.
 */

import { useEffect, useState } from 'react';

export default function usePokeMode() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setOn(root.getAttribute('data-poke') !== 'off');

    read();

    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-poke'] });
    return () => observer.disconnect();
  }, []);

  return on;
}
