import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// Which TypeScript language server lens runs: always its own TypeScript 7's native `tsc --lsp`, never
// the reviewed repository's, so a repository on TypeScript 5 (or none) gets the same one. It still
// reads the repository's tsconfig. The compiled lens carries it beside itself (scripts/compile.ts);
// from the checkout it is in lens's node_modules.

/** The package holding TypeScript 7's native `tsc` and its lib files, for this machine */
export const TSC_PACKAGE = `@typescript/typescript-${process.platform}-${process.arch}`;
/** The folder beside the compiled lens that holds its copy of TSC_PACKAGE */
export const BUNDLED_TSC = 'typescript';

/** TypeScript 7's native `tsc` and its version */
export interface FoundTsc {
  exe: string;
  version: string;
}

/** `tsc` of a TSC_PACKAGE at `dir`, or null when there is none */
function nativeTsc(dir: string): FoundTsc | null {
  const exe = join(dir, 'lib', process.platform === 'win32' ? 'tsc.exe' : 'tsc');
  try {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version?: unknown };
    if (typeof pkg.version !== 'string' || !existsSync(exe)) return null;
    return { exe, version: pkg.version };
  } catch {
    return null;
  }
}

/**
 * The checkout's TSC_PACKAGE folder, or null when it isn't installed. It's `typescript`'s optional
 * dependency, so it's found from `typescript` rather than at a fixed path: in the monorepo's
 * node_modules it sits beside `typescript`, not in lens's own folder.
 */
export function checkoutTscDir(): string | null {
  try {
    const typescript = createRequire(import.meta.url).resolve('typescript/package.json');
    return dirname(createRequire(typescript).resolve(`${TSC_PACKAGE}/package.json`));
  } catch {
    return null;
  }
}

/** lens's own TypeScript 7: the compiled lens's copy, else the checkout's */
export function findTsc(): FoundTsc | null {
  const checkout = checkoutTscDir();
  return nativeTsc(join(dirname(process.execPath), BUNDLED_TSC)) ?? (checkout ? nativeTsc(checkout) : null);
}
