/**
 * poke-copy.js — the playful strings, and the rule about where they may go.
 *
 * WHERE THIS COPY IS ALLOWED
 *
 * Only on text that is decoration: the label on a busy Search button, an extra
 * flavour line under an empty result, the Gotcha badge, a chip beside a success
 * notice. In every one of those places the real information is still on screen,
 * unchanged, in its own element — the joke is additional, never a replacement.
 *
 * WHERE IT IS NOT
 *
 * Nothing here may touch: the statement shown in a confirm dialog, the
 * affected-row count, the typed-confirmation prompt, a delete warning, a row
 * count, a table name, or any error message. This console is where someone
 * deletes an applicant row, and a person reading "It's super effective!"
 * instead of "Delete 1 row from APPLICANTS_NEW_LOAN_CASES_KA" is a person who
 * has not been told what is about to happen. Operational text stays literal in
 * both modes.
 *
 * WHY THE PICKER IS DETERMINISTIC
 *
 * `Math.random()` during render gives the server one string and the client
 * another, and React logs a hydration mismatch on every page load. Everything
 * here is picked by hashing a seed instead, so a given search always gets the
 * same line — which also means the variation reads as "this screen has a
 * personality" rather than as a slot machine.
 */

/** FNV-ish string hash. Small, stable, and the same on both sides of hydration. */
function hash(seed) {
  const text = String(seed ?? '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
}

/** One entry from a list, chosen by seed rather than by chance. */
export function pickFrom(list, seed) {
  if (!list || !list.length) return '';
  return list[hash(seed) % list.length];
}

/* ------------------------------------------------------------------ labels */

/** The Search button, while a search is out. */
export const SEARCHING = [
  'Searching the tall grass…',
  'Checking under every rock…',
  'Scanning the route…',
  'Looking behind the trees…',
  'Following the footprints…',
];

/** Flavour under an empty result for a search that had a term in it. */
export const NOTHING_FOUND = [
  'Nothing rustled in the tall grass.',
  'Not a single wild row appeared.',
  'The route is quiet today.',
  'You searched the whole patch. Nothing.',
  'No tracks, no trail, no rows.',
];

/** Flavour under a table that is genuinely empty. */
export const EMPTY_TABLE = [
  'Nothing here but a sleeping Snorlax.',
  'This route has no wild rows at all.',
  'Everything here is fast asleep.',
];

/** The Gotcha badge. Count is passed in, because the count is real information. */
export function gotchaText(count, seed) {
  const openers = ['Gotcha!', 'All right!', 'Nice catch!', 'Got it!'];
  const opener = pickFrom(openers, seed);
  if (count === 1) return `${opener} A wild row was caught!`;
  return `${opener} ${count} wild rows were caught!`;
}

/** The chip beside a success notice. The summary itself is never touched. */
export const SUPER_EFFECTIVE = [
  "It's super effective!",
  'Critical hit!',
  'The change learned a new move.',
  'Nothing happened by accident.',
];

/** The label on the sidebar patrol, naming what is walking about. */
export const WILD_PREFIX = 'wild';
