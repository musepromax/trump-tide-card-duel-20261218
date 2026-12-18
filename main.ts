// Trump Tide hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop browser
// loads offline, no build step and no network request. This program copies game/
// and screenshots/ from beside this file into the output directory and writes
// dossier.json there with the vendored make.fun library, which is what the judge
// reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with any static server over game/, or open
// game/index.html directly in a browser.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Create the output directory if needed. The output directory itself is never
// deleted, emptied or re-permissioned; only the children we copy get modes set,
// so a read-only or pre-owned /output still hands in cleanly.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Normalise modes on the copied children only: files readable, directories
// traversable, whatever the source checkout happened to carry.
function normaliseModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}
for (const child of ['game', 'screenshots']) {
  const dir = join(out, child);
  if (existsSync(dir) && statSync(dir).isDirectory()) {
    chmodSync(dir, 0o755);
    normaliseModes(dir);
  }
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, game/ within its
// file-count, size and path limits, dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  chmodSync(join(out, 'dossier.json'), 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
