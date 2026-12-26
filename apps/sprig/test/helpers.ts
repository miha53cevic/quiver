// Real repositories for the tests: a bare "origin" and a clone of it, in a temp folder, with a
// fixed identity and dates so shas and orders don't depend on the machine. Each test's pair is a copy
// of one built once per process. Waits are on a condition (`until`, `quiet`), never a fixed sleep,
// and the watcher's debounce is the short `WATCH_TIMING`.

import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, realpathSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

let tick = 1_700_000_000;

/** Where the commits' clock starts (seconds); each git call moves it a minute on. */
export function setClock(seconds: number): void {
  tick = seconds;
}

export function sh(cwd: string, ...args: string[]): string {
  tick += 60;
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_AUTHOR_DATE: `${tick} +0000`,
      GIT_COMMITTER_DATE: `${tick} +0000`,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_NOSYSTEM: '1',
    },
  });
}

export interface Fixture {
  dir: string;
  origin: string;
  repo: string;
  write(path: string, text: string, cwd?: string): void;
  commit(message: string, files?: Record<string, string>, cwd?: string): string;
  cleanup(): void;
}

/** Built once per process, in a folder of its own: what every fixture starts as, and the clock after it */
let template: { dir: string; tick: number } | null = null;

function buildTemplate(): { dir: string; tick: number } {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'sprig-template-')));
  const origin = join(dir, 'origin.git');
  const repo = join(dir, 'repo');
  sh(dir, 'init', '--quiet', '--bare', '-b', 'main', origin);
  sh(dir, 'clone', '--quiet', origin, repo);
  sh(repo, 'config', 'user.name', 'Test');
  sh(repo, 'config', 'user.email', 'test@example.com');
  sh(repo, 'config', 'commit.gpgsign', 'false');
  sh(repo, 'checkout', '--quiet', '-b', 'main');
  writeFileSync(join(repo, 'README.md'), 'hello\n');
  sh(repo, 'add', '-A');
  sh(repo, 'commit', '--quiet', '-m', 'init');
  sh(repo, 'rev-parse', 'HEAD');
  sh(repo, 'push', '--quiet', '-u', 'origin', 'main');
  sh(origin, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  sh(repo, 'remote', 'set-head', 'origin', 'main');
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  return { dir, tick };
}

/**
 * A bare origin with `main` (one commit), and a clone of it at `repo`: a copy of the template, a
 * twelfth of the git calls of building one. The clock is set to where a fresh build leaves it, so
 * every sha after is the same as it would be.
 */
export function fixture(): Fixture {
  template ??= buildTemplate();
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'sprig-test-')));
  cpSync(template.dir, dir, { recursive: true });
  const origin = join(dir, 'origin.git');
  const repo = join(dir, 'repo');
  // the clone's remote is the template's origin, by path
  sh(repo, 'remote', 'set-url', 'origin', origin);
  tick = template.tick;
  const write = (path: string, text: string, cwd = repo) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  };
  const commit = (message: string, files: Record<string, string> = { [`f${tick}.txt`]: message }, cwd = repo) => {
    for (const [path, text] of Object.entries(files)) write(path, text, cwd);
    sh(cwd, 'add', '-A');
    sh(cwd, 'commit', '--quiet', '-m', message);
    return sh(cwd, 'rev-parse', 'HEAD').trim();
  };
  return { dir, origin, repo, write, commit, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Polls `check` until it holds, or fails after `ms`: a wait on a condition, never a fixed sleep */
export async function until(check: () => boolean | Promise<boolean>, what: string, ms = 5000): Promise<void> {
  const end = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await Bun.sleep(10);
  }
}

/** Waits until `list` has stopped growing for `ms`: what was already on its way has landed */
export async function quiet(list: unknown[], ms = 300): Promise<void> {
  let length = -1;
  while (length !== list.length) {
    length = list.length;
    await Bun.sleep(ms);
  }
}

/** The watcher's debounce in tests: short, so a "nothing happened" wait is short too */
export const WATCH_TIMING = { quietMs: 20, maxWaitMs: 100 };
