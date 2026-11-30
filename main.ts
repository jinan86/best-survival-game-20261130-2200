// Ember Isle — main.ts
// The entrypoint for the best-survival-game bounty. It copies the game
// and its screenshots into the output directory and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts.
//
// Run locally:  MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader: /output is used instead, and the program runs twice —
// both runs must write the same bytes, so nothing here depends on the
// clock, the environment, or the order the filesystem lists files.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE);
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(REPO, name);
  const to = join(OUT, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true, dereference: true });
}

mkdirSync(OUT, { recursive: true });
copyTree('game');
copyTree('screenshots');

// buildDossier reads game/ and screenshots/ from OUT and throws on
// anything it refuses (missing index.html, a shot over its cap, ...).
// Let that error fail the run loudly: a half-written entry is worse
// than no entry at all.
const dossier = buildDossier(OUT, CAPS);
writeFileSync(join(OUT, 'dossier.json'), dossier);

// One line on stdout so a local run can confirm what was handed in.
// The bytes on disk are the whole story: the grader runs this program
// twice and requires both runs to write identical bytes.
console.log(`ember-isle: wrote ${join(OUT, 'dossier.json')} (${dossier.length} bytes)`);
