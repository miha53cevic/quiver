// `bun run shadcn add <component…>`: shadcn's components as its CLI writes them for base-nova (Base UI, the Nova
// style, lucide), into src/shadcn/. The CLI runs in a scratch project, not here: it would add packages to this
// package.json and write aliases this repository doesn't use. What it wrote is then made quiver's: relative
// imports that carry `.tsx`, cn from ../cn.ts, no "use client", formatted by the root's Prettier.
// Run with no names, it brings every component already in src/shadcn/ up to date.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', 'src', 'shadcn');
const ROOT = join(import.meta.dirname, '..', '..', '..');

const [command, ...names] = process.argv.slice(2);
if (command !== 'add') {
  console.error('usage: bun run shadcn add [component…]');
  process.exit(1);
}
const wanted = names.length ? names : readdirSync(OUT).map((file) => file.replace(/\.tsx$/, ''));

const scratch = mkdtempSync(join(tmpdir(), 'quiver-shadcn-'));
try {
  writeFileSync(join(scratch, 'package.json'), JSON.stringify({ name: 'scratch', private: true, type: 'module' }));
  writeFileSync(
    join(scratch, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] }, jsx: 'react-jsx' } }),
  );
  mkdirSync(join(scratch, 'src', 'lib'), { recursive: true });
  writeFileSync(join(scratch, 'src', 'lib', 'utils.ts'), 'export const cn = (...names: string[]) => names.join(" ")\n');
  writeFileSync(join(scratch, 'src', 'globals.css'), '@import "tailwindcss";\n');
  writeFileSync(
    join(scratch, 'components.json'),
    JSON.stringify({
      $schema: 'https://ui.shadcn.com/schema.json',
      style: 'base-nova',
      rsc: false,
      tsx: true,
      tailwind: { config: '', css: 'src/globals.css', baseColor: 'neutral', cssVariables: true, prefix: '' },
      iconLibrary: 'lucide',
      aliases: { components: '@/shadcn', ui: '@/shadcn', utils: '@/lib/utils', lib: '@/lib', hooks: '@/hooks' },
    }),
  );
  const cli = spawnSync('bunx', ['--bun', 'shadcn@latest', 'add', ...wanted, '--yes', '--overwrite'], {
    cwd: scratch,
    stdio: 'inherit',
  });
  if (cli.status !== 0) process.exit(cli.status ?? 1);

  const written = readdirSync(join(scratch, 'src', 'shadcn'));
  for (const file of written) {
    const source = readFileSync(join(scratch, 'src', 'shadcn', file), 'utf8')
      .replace(/^["']use client["'];?\n+/, '')
      .replace(/from ["'](?:cn|@\/lib\/utils)["']/g, "from '../cn.ts'")
      .replace(/from ["']@\/shadcn\/([a-z-]+)["']/g, "from './$1.tsx'");
    writeFileSync(join(OUT, file), source);
  }
  spawnSync('bunx', ['prettier', '--write', ...written.map((file) => join(OUT, file))], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  console.log(`src/shadcn: ${written.join(', ')}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
