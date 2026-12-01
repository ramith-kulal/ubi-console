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
  'Peering into the cave…',
  'Wading through the shallows…',
  'Casting a line…',
  'Listening for a rustle…',
  'Checking the Pokédex…',
  'Asking a passing trainer…',
  'Shaking the berry tree…',
  'Reading the route sign…',
  'Sweeping the tall grass again…',
];

/** Flavour under an empty result for a search that had a term in it. */
export const NOTHING_FOUND = [
  'Nothing rustled in the tall grass.',
  'Not a single wild row appeared.',
  'The route is quiet today.',
  'You searched the whole patch. Nothing.',
  'No tracks, no trail, no rows.',
  'Even the Pokédex shrugged.',
  'The grass is just grass today.',
  'A Pidgey flew past. That was it.',
  'Nothing bit. Not even a boot.',
  'You hear wind. You see no rows.',
  'Whatever was here has moved on.',
  'The trail goes cold right about here.',
];

/** Flavour under a table that is genuinely empty. */
export const EMPTY_TABLE = [
  'Nothing here but a sleeping Snorlax.',
  'This route has no wild rows at all.',
  'Everything here is fast asleep.',
  'An empty route. Peaceful, really.',
  'No encounters recorded on this route.',
  'The grass here has never been walked.',
  'Nothing has ever lived in this table.',
];

/**
 * The Gotcha badge.
 *
 * Count is passed in and interpolated, never replaced — how many rows came back
 * is real information and the joke is only the wrapper around it.
 */
export function gotchaText(count, seed) {
  const openers = [
    'Gotcha!',
    'All right!',
    'Nice catch!',
    'Got it!',
    'Excellent!',
    'Right on!',
    'Caught it!',
  ];
  const opener = pickFrom(openers, seed);
  if (count === 1) return `${opener} A wild row was caught!`;
  if (count >= 25) return `${opener} A whole swarm — ${count} wild rows!`;
  return `${opener} ${count} wild rows were caught!`;
}

/** The chip beside a success notice. The summary itself is never touched. */
export const SUPER_EFFECTIVE = [
  "It's super effective!",
  'Critical hit!',
  'The change learned a new move.',
  'Nothing happened by accident.',
  'A direct hit!',
  'The row fainted. Respectfully.',
  'Move landed. No recoil.',
  'That went through.',
  'One hit, one change.',
  'The table takes it well.',
];

/** The label on the sidebar patrol, naming what is walking about. */
export const WILD_PREFIX = 'wild';

/* ------------------------------------------------------- the talkative bits */

/**
 * What the sidebar creature says when you poke it.
 *
 * Seeded on the species plus the click count, so the same creature does not
 * repeat itself and nothing differs between the server render and the client.
 */
export const MUTTERS = [
  'It used Tackle. It was not very effective.',
  'It is staring at the Deploy button.',
  'It has no opinion on the schema.',
  'It would like you to know the grass is fine.',
  'It is pretending not to have seen you.',
  'It wants to help. It cannot help.',
  'It has read the changelog. It has questions.',
  'It is guarding the sidebar. Badly.',
  'It blinked first.',
  'It is thinking about berries.',
  'It approves of this query.',
  'It has filed no tickets today.',
  'It heard a rustle. It was you.',
  'It is off duty in four minutes.',
  'It would not have deleted that row.',
];

/**
 * Trainer tips — a rotating line of decoration in the sidebar.
 *
 * Every one of these is a joke, never a hint about the console: a playful line
 * that reads like instructions is the one way this file could do real harm. If
 * you want to tell someone how the screen works, write it on the screen.
 */
export const TRAINER_TIPS = [
  'A true trainer reads the confirm dialog.',
  'Rare rows appear at unreasonable hours.',
  'Super effective against: nothing in particular.',
  'The tall grass is always greener in UAT.',
  'Every route is someone else production.',
  'You cannot catch what you did not search for.',
  'Press the ball. The ball likes being pressed.',
  'No Pokémon were consulted about this schema.',
  'Legendary rows do not appear in lists.',
  'Carry a spare. Always carry a spare.',
];

/** The welcome line on the login card. */
export const GREETINGS = [
  'Welcome back, trainer.',
  'The route is open.',
  'Your badge, please.',
  'Ready when you are.',
  'The grass is waiting.',
];
