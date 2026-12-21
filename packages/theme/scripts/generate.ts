// Writes src/themes.json: the suggested themes' swatches, derived (derive.ts) from each VS Code theme
// as Shiki loads it, so the apps need no Shiki of their own for them. `bun run themes` at quiver's
// root after changing SUGGESTED_THEMES, a theme file or the derivation; test/generate.test.ts fails until it's run.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { suggestedSwatches } from './swatches.ts';
import { SUGGESTED_THEMES } from '../src/theme.ts';

const out = join(import.meta.dir, '..', 'src', 'themes.json');
writeFileSync(out, JSON.stringify(await suggestedSwatches(), null, 2) + '\n');
console.log(`wrote ${SUGGESTED_THEMES.join(', ')} to ${out}`);
