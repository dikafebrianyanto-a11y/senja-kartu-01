// Senja Kartu hand-in: copy game/ and screenshots/ to the output directory
// and write dossier.json with the kit's buildDossier, byte for byte as the
// gate rebuilds it. MAKEFUN_OUTPUT_DIR stands in for /output locally.

import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const from = join(here, name);
  const to = join(out, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`senja-kartu: game/, screenshots/ and dossier.json (${dossier.length} bytes) written to ${out}`);
