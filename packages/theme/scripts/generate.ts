// Writes src/themes.json: the colors of the themes lens's theme menu suggests, as lens computes them
// (its accent and the chrome's workbench colors), so the other apps need no Shiki of their own.
// `bun run themes` at quiver's root, after a lens theme change; lens's tests fail until it's run.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const lens = resolve(join(import.meta.dir, '..', '..', '..', 'apps', 'lens'));
const highlight = (await import(join(lens, 'src', 'cli-app', 'render', 'highlight.ts'))) as {
  SUGGESTED_THEMES: string[];
  themeSwatch: (name: string) => Promise<unknown>;
};
const themes = await Promise.all(highlight.SUGGESTED_THEMES.map((name) => highlight.themeSwatch(name)));
const out = join(import.meta.dir, '..', 'src', 'themes.json');
writeFileSync(out, JSON.stringify(themes, null, 2) + '\n');
console.log(`wrote ${highlight.SUGGESTED_THEMES.join(', ')} to ${out}`);
