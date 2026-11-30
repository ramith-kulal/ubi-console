#!/usr/bin/env node
/**
 * add-user.js — hash a password with bcrypt and append the user to users.json.
 *
 * Plaintext is never written to disk. The password is read from a TTY prompt
 * with echo off; it is not accepted as an argv value, because argv lands in the
 * shell history and in `ps` output for every other user on the box.
 *
 * Usage:
 *   node scripts/add-user.js <username>
 *   node scripts/add-user.js <username> --reset      # replace an existing hash
 *   node scripts/add-user.js <username> --generate   # mint a password and print it
 *
 * --generate exists for handing a tester an account without a back-and-forth:
 * it invents a strong password, writes only the hash, and prints the password
 * once so it can be passed on. It still never takes a password as an argument,
 * which is the property that keeps secrets out of shell history and `ps` — the
 * password here is OUTPUT, and it is shown exactly once because nothing stores
 * it. Lost means reset, not recover.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolved from the working directory, NOT from __dirname.
 *
 * This used to be `path.join(__dirname, '..', 'users.json')` while
 * lib/session-server.js reads `path.join(process.cwd(), 'users.json')`. When
 * those two disagree — a pm2 app whose cwd is not the project root, a symlinked
 * release directory — accounts get written to one file and read from another,
 * and the only symptom is a login that fails with a correct password. Every
 * other data file in this app resolves from cwd, so the writer now matches.
 *
 * assertProjectRoot() below makes the agreement provable rather than hoped for.
 */
const USERS_PATH = path.join(process.cwd(), 'users.json');

/**
 * Refuse to write unless the working directory really is this project.
 *
 * Writing a credential file into whatever directory someone happened to be in
 * is worse than failing: it looks like it worked.
 */
function assertProjectRoot() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));
    if (pkg.name === 'ubi-ops') return;
  } catch {
    /* fall through to the error below */
  }
  console.error(
    `This must be run from the ubi-console project root.
` +
      `  cwd is: ${process.cwd()}
` +
      `  Run:    cd <ubi-console>  &&  node scripts/add-user.js <username>`
  );
  process.exit(1);
}
const BCRYPT_ROUNDS = 12;
const MIN_LENGTH = 12;
const GENERATED_LENGTH = 20;

/**
 * No l/1/I, no O/0 — a generated password gets read off a screen and typed, or
 * dictated over a call, and those four characters are where that goes wrong.
 * The symbols are the ones that survive a copy-paste through chat clients.
 */
const SAFE_ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_.@';

/** crypto.randomInt, not Math.random: this is a credential. */
function generatePassword() {
  let out = '';
  for (let i = 0; i < GENERATED_LENGTH; i += 1) {
    out += SAFE_ALPHABET[crypto.randomInt(SAFE_ALPHABET.length)];
  }
  return out;
}

function readUsers() {
  if (!fs.existsSync(USERS_PATH)) return [];
  const parsed = JSON.parse(fs.readFileSync(USERS_PATH, 'utf8'));
  if (!Array.isArray(parsed)) throw new Error('users.json must be a JSON array');
  return parsed;
}

/** Prompt without echoing. Resolves to the entered string. */
function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(
        new Error('stdin is not a TTY — run this interactively so the password is not logged')
      );
      return;
    }
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    // Echo suppression: readline writes every keystroke through
    // _writeToOutput. Emit the prompt itself and drop everything else, so the
    // typed password never reaches the terminal (or a scrollback buffer).
    rl._writeToOutput = function _writeToOutput(str) {
      if (str.includes(question)) rl.output.write(question);
    };

    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const args = process.argv.slice(2);

  assertProjectRoot();

  /*
   * --list answers the question that is actually asked when a login fails:
   * which file is being read, and who is in it. The app reads this exact path.
   */
  if (args.includes('--list')) {
    console.log(`users.json: ${USERS_PATH}`);
    const users = readUsers();
    if (!users.length) {
      console.log('  (no accounts)');
    } else {
      for (const u of users) console.log(`  ${u.username}`);
    }
    return;
  }
  const username = args.find((a) => !a.startsWith('--'));
  const reset = args.includes('--reset');
  const generate = args.includes('--generate');

  if (!username) {
    console.error('usage: node scripts/add-user.js <username> [--reset] [--generate]');
    console.error('       node scripts/add-user.js --list');
    process.exit(1);
  }
  if (!/^[a-zA-Z0-9._-]{2,64}$/.test(username)) {
    console.error('username must be 2-64 chars of [a-zA-Z0-9._-]');
    process.exit(1);
  }

  const users = readUsers();
  const existingIndex = users.findIndex((u) => u && u.username === username);
  if (existingIndex !== -1 && !reset) {
    console.error(`user "${username}" already exists — pass --reset to replace the hash`);
    process.exit(1);
  }

  let password;

  if (generate) {
    // No prompt, so this works over a non-interactive SSH command too — which
    // is the whole reason it exists.
    password = generatePassword();
  } else {
    password = await promptHidden(`Password for "${username}": `);
    const confirm = await promptHidden('Confirm password: ');

    if (password !== confirm) {
      console.error('passwords do not match — nothing written');
      process.exit(1);
    }
    if (password.length < MIN_LENGTH) {
      console.error(`password must be at least ${MIN_LENGTH} characters — nothing written`);
      process.exit(1);
    }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const record = { username, passwordHash };

  if (existingIndex !== -1) users[existingIndex] = record;
  else users.push(record);

  // Mode 0600: the hash file should not be world-readable on a shared box.
  fs.writeFileSync(USERS_PATH, `${JSON.stringify(users, null, 2)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });
  try {
    fs.chmodSync(USERS_PATH, 0o600);
  } catch {
    /* best effort */
  }

  console.log(
    `${existingIndex !== -1 ? 'Updated' : 'Added'} "${username}" in ${USERS_PATH} (bcrypt, ${BCRYPT_ROUNDS} rounds)`
  );

  if (generate) {
    console.log('');
    console.log('  ----------------------------------------------------------');
    console.log(`   username   ${username}`);
    console.log(`   password   ${password}`);
    console.log('  ----------------------------------------------------------');
    console.log('   Shown once. Only the hash was written, so this cannot be');
    console.log('   recovered — re-run with --reset --generate to issue a new one.');
    console.log('');
  }
}

main().catch((err) => {
  console.error(`add-user failed: ${err.message}`);
  process.exit(1);
});
