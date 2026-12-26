// What the session tests share: a session on a fixture's repository, and the branch setups they start from.

import { join } from 'node:path';
import { RepoSession, type SessionHost } from '../src/repo/session.ts';
import { DEFAULT_REPO_SETTINGS } from '../src/shared/settings.ts';
import { sh, type Fixture } from './helpers.ts';

export async function open(root: string, host: Partial<SessionHost> = {}): Promise<RepoSession> {
  const session = new RepoSession(root, {
    repoSettings: () => DEFAULT_REPO_SETTINGS,
    protectedBranches: () => [],
    fetchMinutes: () => 0,
    ghKind: () => 'off',
    prs: () => null,
    refreshPrs: async () => {},
    authors: () => {},
    changed: () => {},
    ...host,
  });
  await session.refresh();
  return session;
}

/** Each option as `kind possible why where`, for one readable expectation */

export async function options(session: RepoSession, a: string, b: string): Promise<string[]> {
  const preview = await session.dropPreview(a, b);
  return preview!.options.map((option) => `${option.kind} ${option.possible} ${option.why} ${option.where}`);
}

/** main and feat have each moved since feat left main */

export function diverged(f: Fixture): void {
  sh(f.repo, 'checkout', '-q', '-b', 'feat');
  f.commit('on feat');
  sh(f.repo, 'checkout', '-q', 'main');
  f.commit('on main');
}

/** Someone else's clone of origin: what they push, this repository hasn't fetched */

export function otherClone(f: Fixture): string {
  const other = join(f.dir, 'other');
  sh(f.dir, 'clone', '-q', f.origin, other);
  return other;
}

/** feat, one commit ahead of main, pushed; main checked out */

export function pushedFeat(f: Fixture): void {
  sh(f.repo, 'checkout', '-q', '-b', 'feat');
  f.commit('on feat');
  sh(f.repo, 'push', '-q', '-u', 'origin', 'feat');
  sh(f.repo, 'checkout', '-q', 'main');
}

/** develop on origin only, and fix made from it the way git sets it up: tracking origin/develop */

export function fixFromDevelop(f: Fixture): void {
  sh(f.repo, 'checkout', '-q', '-b', 'develop');
  f.commit('on develop');
  sh(f.repo, 'push', '-q', '-u', 'origin', 'develop');
  sh(f.repo, 'checkout', '-q', 'main');
  sh(f.repo, 'branch', '-q', '-D', 'develop');
  sh(f.repo, 'switch', '-q', '-c', 'fix', 'origin/develop');
  f.commit('on fix');
  sh(f.repo, 'checkout', '-q', 'main');
}
