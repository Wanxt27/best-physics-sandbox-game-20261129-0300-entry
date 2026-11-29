// RUNTUH RAYA — main.ts
// The hand-in program for the make.fun physics sandbox bounty.
// It gathers the entry (game/ + screenshots/) into the output directory
// and writes the dossier the kit's library builds from those files.
//
// The output directory itself is a mount point the grader owns, so it is
// never deleted — only the three entries this program owns are cleared
// first (game/, screenshots/, dossier.json), then written fresh.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function clearOwnedEntries(dir) {
  // Remove only what this program writes, never the directory itself.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(dir, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function handIn() {
  const indexHtml = join(here, 'game', 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error(`missing game/index.html at ${indexHtml} — nothing to hand in`);
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    throw new Error(`missing screenshots/ at ${shotsDir} — take the screenshots first`);
  }
  mkdirSync(outDir, { recursive: true });
  clearOwnedEntries(outDir);
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(outDir, 'screenshots')).filter((f) => !f.startsWith('.')).length;
  console.log(
    `handed in Runtuh Raya to ${outDir} (${shotCount} screenshots, dossier ${dossier.length} bytes)`,
  );
}

handIn();
