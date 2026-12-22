// Finding and running a command-line tool the reader installed (git, gh, an agent, an editor's CLI). An app
// started from the Finder or the Start menu gets a short PATH, so where installers put a CLI is looked in
// too. Commands are spawned with argument lists, never a shell; a Windows `.cmd` runs only through cmd.

import { statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

/** The environment's PATH variable as it's spelled: `Path` on Windows */
export const pathKey = (env: NodeJS.ProcessEnv): string =>
  Object.keys(env).find((name) => name.toUpperCase() === 'PATH') ?? 'PATH';

/**
 * Where installers put a CLI besides the PATH: ~/.local/bin, and on a Mac or Linux Homebrew's, /usr/local's and
 * the system's. Windows looks nowhere outside the home folder.
 */
export const installerDirs = (platform: NodeJS.Platform = process.platform, home: string = homedir()): string[] =>
  platform === 'win32'
    ? [join(home, '.local', 'bin')]
    : [join(home, '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'];

/** The first of `names` on the PATH, else in `dirs`; null when there is none. */
export function findBinary(
  names: string[],
  dirs: string[] = installerDirs(),
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  for (const dir of [...(env[pathKey(env)] ?? '').split(delimiter).filter(Boolean), ...dirs])
    for (const name of names) {
      const file = join(dir, name);
      if (statSync(file, { throwIfNoEntry: false })?.isFile()) return file;
    }
  return null;
}

/** What to spawn for `file` with `args`: a `.cmd` runs only through cmd; anything else as it is. */
export const viaShell = (
  file: string,
  args: string[],
  platform: NodeJS.Platform = process.platform,
): [string, string[]] =>
  platform === 'win32' && /\.cmd$/i.test(file) ? ['cmd.exe', ['/d', '/c', file, ...args]] : [file, args];
