// Open in editor: a hand-off of a folder or a file (at a line) to the reader's editor, which no quiver app is.
// Only these editors, each through its own CLI, with an argument list (never a shell).

import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { findBinary, installerDirs, viaShell } from './bin.ts';
import { EDITOR_NAMES, type EditorId } from './editorIds.ts';

interface Editor {
  /** Its CLI's names: on Windows the installers' .cmd */
  bin: { unix: string; win32: string };
  /** Where its app keeps the CLI, for when it isn't on the PATH: the files, by platform */
  bundled: (platform: NodeJS.Platform, home: string) => string[];
  /** How the CLI opens a file at a line */
  at: (file: string, line: number) => string[];
}

const macApp = (home: string, app: string, ...inside: string[]) => [
  join('/Applications', app, ...inside),
  join(home, 'Applications', app, ...inside),
];

const EDITORS: Record<EditorId, Editor> = {
  vscode: {
    bin: { unix: 'code', win32: 'code.cmd' },
    bundled: (platform, home) =>
      platform === 'darwin'
        ? macApp(home, 'Visual Studio Code.app', 'Contents', 'Resources', 'app', 'bin', 'code')
        : platform === 'win32'
          ? [join(home, 'AppData', 'Local', 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd')]
          : [],
    at: (file, line) => ['--goto', file + ':' + line],
  },
  cursor: {
    bin: { unix: 'cursor', win32: 'cursor.cmd' },
    bundled: (platform, home) =>
      platform === 'darwin'
        ? macApp(home, 'Cursor.app', 'Contents', 'Resources', 'app', 'bin', 'cursor')
        : platform === 'win32'
          ? [join(home, 'AppData', 'Local', 'Programs', 'cursor', 'resources', 'app', 'bin', 'cursor.cmd')]
          : [],
    at: (file, line) => ['--goto', file + ':' + line],
  },
  zed: {
    bin: { unix: 'zed', win32: 'zed.exe' },
    bundled: (platform, home) => (platform === 'darwin' ? macApp(home, 'Zed.app', 'Contents', 'MacOS', 'cli') : []),
    at: (file, line) => [file + ':' + line],
  },
};

/** What to open: absolute paths, a folder before a file in it; `line` puts the last one's caret there */
export interface EditorTarget {
  paths: string[];
  line?: number;
}

export interface EditorOptions {
  /** A command run instead of any editor, given the editor's id and then its arguments: the tests' fake */
  fake?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  home?: string;
}

const editorArgs = (id: EditorId, { paths, line }: EditorTarget): string[] =>
  line === undefined || paths.length === 0
    ? paths
    : [...paths.slice(0, -1), ...EDITORS[id].at(paths[paths.length - 1]!, line)];

/** The command that opens `target` in `id`, or null when its CLI isn't there. */
export function editorCommand(
  id: EditorId,
  target: EditorTarget,
  options: EditorOptions = {},
): [string, string[]] | null {
  const { env = process.env, platform = process.platform, home = homedir() } = options;
  if (options.fake) return [options.fake, [id, ...editorArgs(id, target)]];
  const editor = EDITORS[id];
  const bin =
    findBinary([platform === 'win32' ? editor.bin.win32 : editor.bin.unix], installerDirs(platform, home), env) ??
    editor.bundled(platform, home).find((file) => statSync(file, { throwIfNoEntry: false })?.isFile());
  return bin ? viaShell(bin, editorArgs(id, target), platform) : null;
}

/** Opens `target` in `id`; rejects with what the reader can do when it can't. */
export function openInEditor(id: EditorId, target: EditorTarget, options: EditorOptions = {}): Promise<void> {
  const command = editorCommand(id, target, options);
  if (!command) {
    return Promise.reject(
      new Error(`${EDITOR_NAMES[id]}'s \`${EDITORS[id].bin.unix}\` command isn't installed or on the PATH`),
    );
  }
  return new Promise((resolve, reject) => {
    const child = spawn(command[0], command[1], { stdio: 'ignore', detached: true, windowsHide: true });
    child.once('error', (error) => reject(new Error(`${EDITOR_NAMES[id]} couldn't be started: ${error.message}`)));
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}
