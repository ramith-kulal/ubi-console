# UBI Ops

Internal ops console for the Whatsloan/UBI **UAT** instance (`ip-172-31-21-69`).

Replaces two manual workflows:

- **Module B — Build Deployer** (built): drag-drop an Angular `dist.zip`, validate it,
  swap it in atomically, restart pm2, verify the new build is actually being served,
  auto-roll-back if it is not.
- **Module A — Query Console** (built): browse tables by state, run statements, and
  view / edit / delete rows. Writes are previewed and confirmed before they run.
- **Module C — Bypass flags** (built): edit `ubi-backend/src/config/bypass.json` as
  switches, then back up, write atomically, restart pm2 and verify — instead of
  `nano src/config/bypass.json` followed by `pm2 restart 0`.

Next.js 14 (App Router), plain JavaScript, no database of its own.

---

## Safety properties — do not remove these

| Property | Why it exists |
|---|---|
| Binds `127.0.0.1:4300` only | Every other service on this box binds `0.0.0.0`, so the EC2 security group is the only control. This app combines authenticated arbitrary DB access over Aadhaar/PAN/KCC/credit data with server-side command execution — a login page must not be the only thing between it and the internet. Access is via SSH tunnel. |
| Client sends only a **target key** | Never a path, never a command. Any path arriving from the browser would make this "write anywhere as `ubi-backend`, then run it". |
| `execFile(cmd[0], cmd.slice(1))` | No shell, no string interpolation, so no command-injection sink. |
| Zip-slip guard in [lib/zip-inspect.js](lib/zip-inspect.js) | Archive extraction is the classic path-traversal RCE. `../`, absolute paths, drive prefixes, NUL bytes and symlink entries are all rejected from the archive *listing*, before a byte is written. |
| Health check asserts the new `main.<hash>.js` | `PM2_SERVE_SPA: true` falls back to `index.html` for every path, so an HTTP 200 proves nothing — a stale build answers 200 just as happily. |
| Confirm tokens bind target + staged upload + sha256 | A token minted for one artifact cannot be replayed to deploy a different one, or the same one to a different target. |
| Bypass flags: only keys already in the file, with their existing types | The browser cannot invent a flag, delete one, or turn a boolean into a list. A typo'd flag name would be a flag the backend never reads — a bypass that silently does nothing is the worst outcome available here, so it is refused rather than written. |
| Bypass writes are atomic (temp file + `rename`) and preceded by a backup | `require('./bypass.json')` in a running backend can read a file mid-write. A rename means a reader sees the old file or the new one, never half of one. |
| Bypass changes are digest-bound both ways | The confirm token binds the file as reviewed **and** the file to be written, so a concurrent `nano` session over SSH is detected and refused rather than clobbered. |
| Every computed path re-checked with `assertInside()` | Defence in depth before any write or delete. |
| No production reference anywhere | Grepping the project for the prod proxy IP or prod store name returns nothing (see "Verification" below). The DB endpoint is hardcoded to loopback in [lib/db.js](lib/db.js), so prod is unreachable by construction rather than by policy. |

**Never run** `nvm alias default 20` or `pm2 update`. The pm2 daemon runs under Node 16
and all four existing apps inherit that interpreter; changing the default Node and then
updating/resurrecting the daemon would silently migrate `ubi-backend`, `mock-server`,
`frontend-etb-ntb` and `ubi-frontend` onto Node 20.

---

## Install on the instance

```bash
ssh ubi-backend@3.7.233.228
cd /home/ubi-backend/ops-dashboard

nvm install 20                    # do NOT set it as the default
node -v                           # confirm v20.x

npm ci
```

Create the two secrets (this file is gitignored and must never be committed):

```bash
cat > .env.local <<EOF
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
CONFIRM_HMAC_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
EOF
chmod 600 .env.local
```

Add yourself a login (password is prompted, never passed as an argument, never stored
in plaintext):

```bash
node scripts/add-user.js ramith
```

Build and start under pm2, **pinning only this app to Node 20**:

```bash
npm run build

pm2 start npm --name ubi-ops \
  --interpreter /home/ubi-backend/.nvm/versions/node/v20.<x>.<y>/bin/node \
  -- start
pm2 save
```

`npm start` binds `127.0.0.1:4300`. Reach it from your laptop with:

```bash
ssh -L 4300:localhost:4300 ubi-backend@3.7.233.228
# then open http://localhost:4300
```

---

## One-time migration per target

`ubi-dist` is currently a real directory. The deployer needs a symlink so releases can
be swapped atomically. Check status first:

```bash
node scripts/migrate-target.js                       # status of all targets, changes nothing
node scripts/migrate-target.js bankers-dashboard     # dry run, shows the exact steps
node scripts/migrate-target.js bankers-dashboard --confirm
```

It moves `ubi-dist` into `releases/legacy-<YYYYMMDD>/`, symlinks it back, restarts pm2,
then verifies the site serves. It is idempotent and refuses to touch a directory with no
`index.html`. **Do `bankers-dashboard` first**, confirm the site works, then
`etb-ntb-frontend`.

After migration it reports the legacy `ubi-dist.bak*`, `newfileunzipped` and ~30 loose
zips that could be cleaned up. It **never deletes them** — review by hand.

After a deploy, confirm SPA mode survived:

```bash
pm2 env 6 | grep PM2_SERVE_SPA      # must still be true
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4200/some/deep/route   # 200, not 404
```

Restart (never delete-and-re-add) is what preserves `PM2_SERVE_SPA`.

---

## How a deploy works

1. Drop a `.zip` on a target card → `POST /api/deploy/upload`. Lands in
   `.staging/<uuid>/`. **Nothing live is touched.**
2. Validation: magic bytes, zip-slip, `index.html` present (root or one wrapper folder),
   size and zip-bomb caps. Plus a **diff against what is live** — added/removed/changed
   files and the old→new `main.<hash>.js`, with a prominent warning if the archive is
   identical to the current release, or is missing a large share of live files.
3. Confirm → `POST /api/deploy/commit`, which streams progress over SSE:
   - **extract** to `releases/<YYYYMMDD-HHMMSS>/`, stripping the wrapper folder;
     writes `meta.json` and retains the uploaded zip beside the release
   - **atomic swap**: `fs.symlink` to a temp name, then `fs.rename` over the live link
   - **restart**: `pm2 restart <name>` via `execFile`, stdout/stderr streamed
   - **health check**: fetch the health URL, assert the new bundle is referenced, retry
     with backoff
   - **prune** to `keepReleases` (5), logging exactly what was removed
4. Health-check failure → **automatic rollback** to the previous release, then restart
   and report, with the full log retained. The failed release is marked in its
   `meta.json` so the Releases list shows it as `FAILED`.
5. A lockfile per target prevents two people swapping concurrently.

Rollback from the Releases screen runs the same swap → restart → health-check path.

---

## Module C — Bypass flags

`/bypass` renders `src/config/bypass.json` as one row per key, in file order, and
replaces the SSH loop:

```
nano src/config/bypass.json   →   pm2 restart 0
```

Three things went wrong with that. `nano` writes an invalid JSON file just as happily
as a valid one, and the backend then fails to boot on a file nobody kept a copy of.
`pm2 restart 0` addresses a process by index, and indexes move. And there was no record
of who turned `V1_ENCRYPTION_BYPASS` on, or when.

**Two clicks total: flip a switch, then press the one button that appears.** There is no
separate review step and no confirm dialog — neither was earning its click. The pending
change is printed as chips in a bar pinned to the bottom of the viewport, directly beside
a red button that says what it will do (`Enable 1 bypass & restart`, or `Apply 3 changes
& restart`). Editing is local, so nothing is sent until that button is pressed.

The server still validates the change before writing, and the editable keys and their
types come from the file, not from the browser:

| Value in the file | Control | Accepted |
|---|---|---|
| `true` / `false` | switch | boolean only |
| `"uat"` | text | printable, single line, ≤ 200 chars |
| `3` | text | finite number |
| `["bre_status", ...]` | text, comma-separated | `[A-Za-z0-9_.-]{1,64}` per entry, no duplicates |
| `{ ... }`, `null`, mixed array | shown, not editable | — |

The button then plans and applies in one go — `POST /api/bypass` mints a confirm token
bound to the file's before/after digests, and `POST /api/bypass/apply` streams the write
over SSE:

- **backup** — the current file is copied to `.bypass-backups/bypass-<ts>-<user>.json`
  (beside the config file) *before* anything is written
- **write** — temp file in the same directory, `fsync`, `rename`; the original file mode
  is preserved and the file's own indentation is detected and reproduced
- **restart** — `pm2 restart <name>` (by name, never by index) via `execFile`, argv array,
  no shell
- **health** — `pm2 jlist` polled with backoff, and the process must be `online` in **two
  consecutive samples with the same restart count**. One `online` sample proves nothing:
  a crash-looping app is online for a fraction of a second at a time, which is exactly
  what a bypass.json the backend cannot boot with produces.
- **prune** to `keepBackups` (30)

Health failure → the backup is written back and pm2 restarted again, so a bad flag value
self-heals. If even that fails, the log says where the backup file is.

Every write is appended to `data/bypass-audit.jsonl` — `written` as soon as the bytes
land, then `verified` or `rolled-back` — and the last 25 entries are shown under the
panel. These flags disable OTP verification, payload encryption and credit-bureau calls;
"who turned this on, and is it still on" is a question that gets asked after the fact,
by which point the pm2 log has rotated.

The target is configured in [bypass-targets.json](bypass-targets.json) — path, pm2 name
and restart argv, none of which the browser can supply:

```json
{
  "ubi-backend": {
    "configPath": "/home/ubi-backend/server/ubi-backend/src/config/bypass.json",
    "restartCommand": ["pm2", "restart", "ubi-backend"],
    "healthUrl": null
  }
}
```

Set `healthUrl` to a backend URL to also require an HTTP response below 500 before a
change is accepted; with `null`, the health gate asserts the process is up but not that
it serves correct responses, and the UI says so.

---

## Tests

```bash
npm test        # 205 tests, no test framework dependency
```

Covers both security boundaries directly:

- **query-guard** — statement classification and channel routing, mandatory `WHERE`,
  comments-inside-strings vs real comments, multi-statement rejection, alias handling
  for both `UPDATE` and `DELETE` shapes, DDL object-name extraction.
- **zip-inspect** — hand-crafted zip-slip / absolute-path / symlink-entry archives,
  zip-bomb ratios, nested `dist/<project>/browser/` layouts, custom entry documents.
- **confirm-token** — binding and expiry, including cross-payload replay.
- **deploy** — a full integration suite against a real filesystem and HTTP server.
- **bypass** — a full integration suite against a real filesystem and a real child
  process. The fake `pm2` reads the config file it was pointed at and reports `errored`
  when it contains `BROKEN: true`, so the health gate and the auto-restore are actually
  exercised; a double that always reported `online` would pass with both deleted.

To verify no production reference exists (spec §8):

```bash
grep -ri "<prod-proxy-ip>\|<prod-store-name>" . --exclude-dir=node_modules --exclude-dir=.next
```

The integration suite models the one pm2 behaviour that makes this subtle: `pm2 serve`
resolves the served directory once and holds it, so swapping the symlink changes nothing
until restart. A test server that re-read the symlink per request would pass even if the
restart were removed entirely.

---

## Layout

```
lib/query-guard.js    statement analysis + channel routing  ← security boundary (Module A)
lib/zip-inspect.js    archive validation + diff vs live     ← security boundary (Module B)
lib/db.js             NoSQL client (endpoint HARDCODED), PK lookup, key-based row ops
lib/deploy.js         extract, swap, restart, verify, rollback, prune, lock
lib/bypass.js         bypass.json read/validate/atomic-write, restart, verify, restore (Module C)
lib/targets.js        server-side target allowlist + assertInside()
lib/confirm-token.js  stateless HMAC confirm tokens
lib/staging.js        upload scratch space
lib/auth.js           jose JWT access+refresh pair (Edge-verifiable in middleware.js)
lib/token-revocation.js  disk-backed denylist -- what makes logout mean something
lib/uat-audit.js      rolling record of the last 200 changes made on UAT
lib/ecdh.js           P-256 ECDH + HKDF-SHA256 + AES-256-GCM  <- mirrors ubi-backend
lib/ecdh-store.js     derived AES keys, in memory only, bound to a login
lib/secure-route.js   withEncryption() -- decrypts the request, encrypts the reply
scripts/migrate-target.js   one-time directory → symlink conversion
scripts/add-user.js         bcrypt user management
scripts/gen-tables.js       generates data/tables.json from ubi-backend

app/globals.css             the console: layout, density, colour-as-meaning
app/poke-theme.css          Poké mode, layered on top of it — additive only
app/poke-sprites.css        the creatures and every animation they have
app/poke-copy.js            the playful strings, and the rule on where they may go
app/components/PokeBall.js  the themed marker (bullet, spinner, success cue)
app/components/Pokemon.js   14 inline-SVG sprites, TRAITS, speciesFor()
```

State lives on disk by design: `users.json`, `saved-queries.json`, per-release
`meta.json`. No app database.

### Poké mode

The skin: a Pokémon GO palette, a drifting map behind the frame, a Poké Ball as the
marker that spins while a search runs and wiggles when one lands, and a `Gotcha!` badge
when a search that was looking for something finds it.

It is a layer, not a rewrite. [app/globals.css](app/globals.css) still describes the
console; [app/poke-theme.css](app/poke-theme.css) only re-points colour tokens and adds
decoration on top, so deleting that file and its import in
[app/layout.js](app/layout.js) leaves the original tool intact. Two rules it keeps to:

- **Colour still carries meaning.** Destructive stays red, the environment badge stays
  amber, ok stays green. The palette moved; the code did not.
- **Nothing animated sits between a person and a confirmation.** The motion is on chrome,
  empty states and the post-search flourish — never on a preview, a statement, or a
  button that is about to change a row.

**The creatures.** Fourteen sprites — Pikachu, Charmander, Bulbasaur, Squirtle, Eevee,
Snorlax, Jigglypuff, Psyduck, Meowth, Gengar, Magikarp, Ditto, Mew and Voltorb — live in [app/components/Pokemon.js](app/components/Pokemon.js) as inline SVG on
a 64×64 viewBox, drawn as original stylised shapes to one shared contract (flat fills, a
2px outline on every major shape, nothing touching the edge of the box). Each one's parts
are grouped `.pk-body` / `.pk-tail` / `.pk-head` in that paint order, and that grouping is
load-bearing: [app/poke-sprites.css](app/poke-sprites.css) animates the groups on
deliberately mismatched periods (2.9s, 3.7s, 1.7s), which is what makes a creature look
like it is breathing instead of like a picture being scaled. Keep the group names if you
add one.

**Each species moves differently**, from the `TRAITS` table in the same file: Mew and
Gengar float, Magikarp flops, Psyduck's head shakes with a headache and drips sweat,
Jigglypuff squashes like a balloon and gives off notes, Ditto wobbles, Voltorb twitches,
Meowth's coin catches a gleam, Pikachu crackles. `behaviour` is a CSS class applied to the
`<svg>`; `floats` tells a caller the creature has no ground contact, which is how the
sidebar patrol knows to withhold the trot.

Where they turn up: one walks the grass at the bottom of the sidebar (click it for the
next species — it goes white like an evolution), one runs across the panel header while a
search is out, a line of four parades across it when a search lands ten rows or more, one
is caught by the thrown ball in the `Gotcha!` badge, and one rises out of the tall grass
on an empty result — Snorlax, asleep, when the table itself is empty. Species are chosen
by hashing the table name (`speciesFor`), never randomly: a random pick would differ
between the server and client renders and log a hydration mismatch on every load.

**Playful copy** lives in [app/poke-copy.js](app/poke-copy.js), which carries the rule
about where it is allowed. It may touch the label on a busy Search button, a flavour line
under an empty result, the `Gotcha!` badge and a chip beside a success notice — places
where the real information is still on screen in its own element and the joke is
additional. It may not touch the statement in a confirm dialog, the affected-row count,
the typed-confirmation prompt, a delete warning, a row count, a table name or any error.
Someone reading “It's super effective!” instead of “Delete 1 row from
APPLICANTS_NEW_LOAN_CASES_KA” has not been told what is about to happen. Strings that
are *replaced* rather than added to go through the `usePokeMode` hook; everything additive
is gated in CSS, so it never reaches the accessibility tree twice.

The toggle in the topbar writes `data-poke="off"` on `<html>` and remembers it in
`localStorage`, per browser. An inline script in the root layout re-applies the choice
before the first paint, so turning it off does not mean a blue flash on every
navigation. `prefers-reduced-motion` removes the movement and keeps the colours.

---

## Sessions, tokens and logout

Two tokens, both HS256 via `jose`, both httpOnly + SameSite=strict cookies:

| | life | sent | purpose |
|---|---|---|---|
| access (`ubi_ops_session`) | 2h | every request | what the Edge middleware verifies |
| refresh (`ubi_ops_refresh`) | 12h | `/api/auth/refresh` | mints a new pair |

Both carry the same `sid`, and every token gets its own `jti`.

**The `typ` claim is load-bearing.** Without it a refresh token — which lives six times
longer — would be accepted anywhere an access token is, and the short access life that
bounds a theft would be worth nothing. `verifyToken` refuses a token of the wrong kind,
and there is a test for each direction.

**Logout revokes, it does not just clear.** Deleting a cookie logs out the browser in
front of you; it does nothing about a copy taken from a shared machine. `/api/logout`
writes the `sid` to [lib/token-revocation.js](lib/token-revocation.js), so both tokens
and anything later minted from that login stop working. The list is on disk, pruned once
entries expire, and written atomically.

**There is an absolute ceiling.** Rotation on its own never ends — each refresh mints
another 12-hour token — so an `ath` (auth time) claim is stamped at login, carried
unchanged through every rotation, and refused past `MAX_SESSION_SECONDS` (24h). The
refresh route also re-checks that the account still exists, so removing someone from
`users.json` actually ends the sessions they are already holding.

**Revocation entries are bounded by the longest life any token on that session could
have**, never by the exp of whichever token was presented. That distinction is not
cosmetic: if a second party has already rotated the session they hold a newer token with
a later expiry, and bounding the entry by the older one lets the denylist lapse while
their token is still valid — quietly resurrecting a session hours after it was killed.

**Refresh rotates, and reuse is treated as compromise.** Each refresh burns the token it
spent. Presenting an already-spent one means the session is no longer exclusively the
operator's, so the whole `sid` is revoked — which does force a fresh login, and that is
the point.

**Except within 30 seconds**, where a replay is a second *tab*, not a second *party*:
two tabs opened together both refresh on mount and share one cookie jar, so the loser
arrives with a token the winner already spent. That returns 200 and issues nothing. The
cost of the window is that a theft replayed inside 30 seconds goes undetected; the
alternative was logging people out for opening a second tab.

### Where revocation is and is not enforced

`middleware.js` runs in the **Edge** runtime and has no filesystem, so it checks
signature, issuer, audience, expiry and `typ` — not revocation. Revocation is enforced in
`getSession()` in [lib/session-server.js](lib/session-server.js), which every API route
and the root layout already go through. A revoked token can therefore still get a routing
decision out of the middleware, and still cannot read a row or render the shell. If you
add a route that reaches data without `requireSession()`, you have stepped outside this.

The browser trades the refresh token on a timer and on `visibilitychange`
([useSessionRefresh](app/components/useSessionRefresh.js)) — the visibility trigger is
the one that matters, for the laptop that slept through lunch.

## Request/response encryption

ECDH P-256 → HKDF-SHA256 → AES-256-GCM, with the **same curve, salt, info and wire shape
as ubi-backend**, so there is one scheme to understand across the two codebases:

```
POST /api/crypto/handshake   { clientPublicKey }  ->  { sessionId, serverPublicKey }
header                       x-session-id: <sessionId>
request body                 { iv, data, tag }                        (hex)
response body                { encrypted: true, payload: {iv,data,tag} }
```

The AES key never crosses the wire — both sides derive it. Keys live in memory only
([lib/ecdh-store.js](lib/ecdh-store.js)): persisting them would hand anyone who reads the
filesystem the ability to decrypt captured payloads, which is the exact property
ephemeral agreement exists to deny. A restart simply forces a new handshake.

Unlike ubi-backend, **the server mints the session id** and records which login owns it,
so a handshake cannot be borrowed by another browser.

Applied via `withEncryption()` to the routes that return PII: `/api/ops`,
`/api/query/preview`, `/api/query/execute`, `/api/row`. The handlers are unchanged and
unaware of it.

**Be clear-eyed about what this is for.** The app is already behind an SSH tunnel, so
this is not protecting bodies from a network attacker. It keeps Aadhaar, PAN and credit
data out of the browser's network panel, out of local debugging proxies and out of
anything that logs HTTP bodies. In the default `optional` mode a caller may simply
decline to encrypt, so it is payload hygiene and **not an access control** —
authentication is the JWT. `OPS_ENCRYPTION=required` is the mode that forecloses
plaintext, at the cost of every non-browser client needing a handshake first.

---

## UAT activity log

Every change made through the UAT proxy is recorded: **who did it, what it was, and
when**. The last 200 are kept — the oldest fall off the end — and shown in a `Recent
activity` panel on `/uat-operations`.

Only the operations that CHANGE something are recorded (`plan` and `execute`). Reads are
deliberately excluded: a tester clicking around produces dozens of searches, and with a
200-entry window they would push every actual change out within an afternoon.
`AUDITED_OPS` in [lib/uat-audit.js](lib/uat-audit.js) is the one place to change that.
`plan` is kept alongside `execute` because it records intent — a change previewed and
then abandoned leaves no other trace.

**The trail must not become a second copy of the data it audits.** No request bodies and
no response rows are stored. An allowlist of named fields is kept (`state`, `table`,
`action`, `id`, `status`, `searchField`) and any search value goes through the same mask
`/api/ops` uses, so an Aadhaar number cannot land in it — a denylist would mean every new
backend field is logged in full until somebody notices. There is a test that asserts a
PAN, an account number and a nested Aadhaar all fail to appear in the file.

Written by the proxy as a side effect of the operation it describes, read through
`GET /api/uat-audit`. There is no endpoint that writes or clears it from the browser: a
log the caller can edit proves nothing.

## Accounts

```bash
node scripts/add-user.js <username>                 # prompts, TTY only
node scripts/add-user.js <username> --generate      # mints one and prints it once
node scripts/add-user.js <username> --reset         # replace an existing hash
```

`--generate` is for handing a tester an account without a back-and-forth: it invents a
20-character password, writes only the bcrypt hash, and prints the password once. It
still never takes a password as an argument — that is what keeps secrets out of shell
history and `ps` — so the password here is *output*. Nothing stores it: lost means reset,
not recover. The generated alphabet omits `l/1/I` and `O/0`, because these get read off a
screen and dictated over a call.

---

## Module A — Query Console

### Statement policy

**All statement types are permitted, including DDL.** This overrides the original
spec's SELECT/UPDATE/DELETE whitelist — a deliberate decision by the tool's owner.
What the guard still does is make the blast radius visible before anything runs:

| Statement | Treatment |
|---|---|
| `SELECT` | Runs immediately. `LIMIT 500` appended if you didn't set one. |
| `INSERT` / `UPSERT` | Confirm step. No preview is possible — the rows don't exist yet. |
| `UPDATE` / `DELETE` | **`WHERE` is mandatory.** The exact affected rows are previewed, then confirmed. |
| `DROP` / `TRUNCATE` / `CREATE` / `ALTER` / `GRANT` | Confirm step requiring the **object name to be typed**. No preview can exist and nothing is reversible. |

The `WHERE` requirement on `UPDATE`/`DELETE` is kept because a row-level preview is
genuinely achievable there, so running blind buys nothing. DDL has no such option,
hence the typed confirmation instead.

Still refused outright, for all statement types:

- **More than one statement per run** — two statements would share one confirmation.
- **SQL comments** (`--`, `/* */`) — an apostrophe inside `/* it's fine */`
  desynchronises quote tracking, so the preview could describe different rows than the
  statement touches. That silent divergence is the worst failure this module can have.
- Unterminated strings, unbalanced parens, ambiguous `WHERE`.

### Execution channels

Oracle NoSQL does not accept DDL through `query()`. [lib/query-guard.js](lib/query-guard.js)
classifies each statement and [lib/db.js](lib/db.js) dispatches it:

- `query()` — SELECT, INSERT, UPSERT, UPDATE, DELETE
- `tableDDL()` — CREATE/DROP/ALTER TABLE, CREATE/DROP INDEX, TRUNCATE
- `adminDDL()` — GRANT, REVOKE, namespace/user/role statements

Getting this wrong means DDL simply fails, so the routing is functional, not cosmetic.

### Confirm tokens

A write needs an HMAC token bound to the **exact statement text**, minted by
`/api/query/preview`. A token from `DELETE … WHERE id='1'` will not authorise
`… id='2'`, nor a different table, nor a different case. 120s TTL.

### Operations screen

`/` is the everyday-task screen: pick a state and a table, search, act on a row. It
builds no SQL in the browser — [lib/ops-actions.js](lib/ops-actions.js) does that, so a
custId typed into the search box cannot break out of its literal and widen a `WHERE`.

Two interaction rules it follows:

- **The value is the control.** `appStatus` is a dropdown on the row itself, showing what
  the row currently holds. Picking a new status goes straight to the confirm dialog — it
  used to be a button that opened a dialog that contained the dropdown, which was three
  clicks to change one field. If a row holds a status that is not in
  `data/app-statuses.json`, that value is added to its own dropdown rather than the
  select silently displaying a different one.
- **One header, not a label per value.** Results are fixed columns with the field names
  in a single sticky header. Repeating `custId … applicant_name …` on every row meant
  nothing lined up, so scanning a result set was reading rather than glancing.

**Searching by Aadhaar.** The applicant table's `Find by` list includes
`aadhar_details.aadharNo` — a path into the `aadhar_details` JSON column, and the same
one ubi-backend matches on. Two things worth knowing before you use it:

- A pasted number may carry its printed grouping (`1234 5678 9012`); the separators are
  stripped. A run of digits that is not exactly 12 is refused rather than searched for,
  because a truncated number returns an empty grid that reads as "no such applicant".
- **A vaulted row does not store the number.** Where `aadhar_vaulted` is set, that column
  holds the Aadhaar vault's *reference key*. ubi-backend resolves a typed number to its
  refKey before querying; this console has no vault credentials and searches for exactly
  what it is given, so a 12-digit search finds only un-vaulted rows. Paste the reference
  key to find a vaulted one — the search box accepts either.

The number never reaches the server log: `/api/ops` masks it to its last four digits
(`maskForLog` in [lib/ops-actions.js](lib/ops-actions.js)).

**Delete is its own button; recoverable fixes share a menu.** A status can be set back
and a cleared field can be re-fetched, so those live in one `Fix…` menu per row (the
field-clear allowlist from `NULLABLE_PATHS` is an option group inside it). A delete
cannot be undone, so it does not belong one line below "clear docs.assets.bhoomi" in the
same list — it is a separate `Delete` button, styled as an outline rather than solid red:
a column of solid red buttons down a 50-row list shouts louder than the action deserves
and trains the eye to ignore it.

Every one of them still goes plan → `/api/query/preview` → confirm →
`/api/query/execute`, so the affected-row count, the exact statement, and the typed
confirmation on a delete are unchanged.

### Row editing

Clicking ✎ on a result row opens an editor that uses the driver's `get`/`put`/`delete`
by **full primary key** rather than SQL text — mirroring `deleteQuery` /
`deleteQueryV2..V4` in ubi-backend's `sqlqueries.js`. For the most common operation in
this console (fixing or removing one applicant / custid record) there is then no clause
to mistype and no chance of matching more rows than intended.

The primary key is read from the database via `getTable()`, never hardcoded — a wrong
key would mean an "edit" silently writing a new row and leaving the original behind.
Primary key columns are not editable for the same reason, and a partial key is rejected.

Note `put()` replaces the **whole row**, so the editor merges scalar edits over the
loaded row rather than sending a patch. Nested fields (`profile`, `docs`, `trackerObj`,
`crifReport`) are edited via the JSON tab.

### Table browser

`data/tables.json` is generated from `ubi-backend/src/database/tables.json` by
`npm run gen-tables` — **26 groups, 1278 table refs**, not the 8 named in the build
spec. The extra ones (`MAHARASHTRA`, `OD`, `TN`, `RJ`, `GJ`, `CH`, `TR`, `AS`, plus
non-state blocks like `SATSURE`, `PROFILE`, `CIBIL`) are real. Grouping is faithful
rather than flattened.

The generator also reports the **51 state keys shadowed by `GENERAL`**: ubi-backend's
`generalutils/utils.js` spreads the `GENERAL` block last, so a key present in both
silently resolves to the GENERAL table there. Those are tagged `shadowed` in the rail,
because the one place that ambiguity must not exist is the screen where someone is
deciding which physical table to edit.

Regenerate after a `tables.json` change:

```bash
npm run gen-tables    # needs the ubi-backend checkout; pass --source if it moved
```

### Saved queries

Opening a saved query **loads it into the editor and nothing more** — "Open in Terminal"
says where the text goes. There is deliberately no one-click path from the list to a
destructive statement.

Deleting a saved query asks inline before it goes. It is not a database write, so it has
no confirm token, but it is still someone else's work being thrown away by the button
next to the one you wanted, and this list has no undo.
