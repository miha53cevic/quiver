// GitHub's CLI, read-only: finding it, and running it with no prompts, pager, colors or update notices, under a
// timeout. What each app asks it (lens: a PR's base and the open PRs; sprig: the PRs' marks, avatars) and how
// it reads the answers stay in the app.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { findBinary, installerDirs, viaShell } from './bin.ts';

const execFileAsync = promisify(execFile);

/** The `gh` to run: the app's override (`fake`, the tests'), else the PATH's, else where its installers put it. */
export function findGh(fake: string | undefined, env: NodeJS.ProcessEnv = process.env): string | null {
  if (fake) return fake;
  return findBinary(process.platform === 'win32' ? ['gh.exe'] : ['gh'], installerDirs(process.platform), env);
}

export interface GhCall {
  /** Where gh is (findGh); null: it isn't, and nothing runs */
  path: string | null;
  cwd?: string;
  /** ms: a slow call must not hold the app up */
  timeout: number;
  /** bytes of output at most (Node's default is 1 MiB) */
  maxBuffer?: number;
}

/** gh's output and exit code; code null: it didn't run, or didn't answer in time. Never throws. */
export async function runGh(args: string[], call: GhCall): Promise<{ stdout: string; code: number | null }> {
  if (!call.path) return { stdout: '', code: null };
  try {
    const [file, argv] = viaShell(call.path, args);
    const { stdout } = await execFileAsync(file, argv, {
      cwd: call.cwd,
      timeout: call.timeout,
      ...(call.maxBuffer && { maxBuffer: call.maxBuffer }),
      windowsHide: true,
      env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_PAGER: '', NO_COLOR: '1', GH_NO_UPDATE_NOTIFIER: '1' },
    });
    return { stdout, code: 0 };
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    return { stdout: '', code: typeof code === 'number' ? code : null };
  }
}
