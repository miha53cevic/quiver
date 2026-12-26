// A repository's session against a real one: what a branch dropped on another offers (rebase, merge,
// fast-forward), where each runs and why one can't; pulls, and what stops one.

import { afterEach, expect, test } from 'bun:test';
import { join } from 'node:path';
import { fixture, sh, type Fixture } from './helpers.ts';
import { diverged, open, options, otherClone, pushedFeat } from './session.ts';

let f: Fixture;
afterEach(() => f?.cleanup());

test('two branches that each moved: rebase and merge, no fast-forward', async () => {
  f = fixture();
  diverged(f);
  const session = await open(f.repo);
  const preview = await session.dropPreview('feat', 'main');
  expect([preview!.aheadA, preview!.behindA]).toEqual([1, 1]);
  expect(await options(session, 'feat', 'main')).toEqual([
    'rebase true null null',
    'merge true null null',
    "ff false main has commits feat doesn't null",
  ]);
});

test('a branch ahead of another: every kind, and the fast-forward', async () => {
  f = fixture();
  sh(f.repo, 'checkout', '-q', '-b', 'feat');
  f.commit('on feat');
  sh(f.repo, 'checkout', '-q', 'main');
  const session = await open(f.repo);
  expect(await options(session, 'feat', 'main')).toEqual([
    'rebase false feat already has every commit of main null',
    'merge true null null',
    'ff true null null',
  ]);
});

test('changes not committed here block what runs here', async () => {
  f = fixture();
  diverged(f);
  f.write('README.md', 'changed\n');
  const session = await open(f.repo);
  expect(await options(session, 'feat', 'main')).toEqual([
    'rebase false this folder has changes null',
    'merge false this folder has changes null',
    "ff false main has commits feat doesn't null",
  ]);
});

test('a branch checked out in a worktree: the rebase runs there', async () => {
  f = fixture();
  diverged(f);
  const tree = join(f.dir, 'tree');
  sh(f.repo, 'worktree', 'add', '-q', tree, 'feat');
  const session = await open(f.repo);
  expect(await options(session, 'feat', 'main')).toEqual([
    `rebase true null ${tree}`,
    'merge true null null',
    "ff false main has commits feat doesn't null",
  ]);
  f.write('x.txt', 'dirty\n', tree);
  await session.refresh();
  expect((await options(session, 'feat', 'main'))[0]).toBe(`rebase false tree has changes ${tree}`);
});

test('a fast-forward onto a worktree with changes says so', async () => {
  f = fixture();
  sh(f.repo, 'checkout', '-q', '-b', 'feat');
  f.commit('on feat');
  sh(f.repo, 'checkout', '-q', '--detach');
  const tree = join(f.dir, 'tree');
  sh(f.repo, 'worktree', 'add', '-q', tree, 'main');
  f.write('x.txt', 'dirty\n', tree);
  const session = await open(f.repo);
  expect((await options(session, 'feat', 'main'))[2]).toBe(`ff false tree has changes ${tree}`);
});

test('onto a remote branch: only a rebase', async () => {
  f = fixture();
  diverged(f);
  sh(f.repo, 'push', '-q', 'origin', 'main');
  const session = await open(f.repo);
  const [rebase, merge, ff] = await options(session, 'feat', 'origin/main');
  expect(rebase).toBe('rebase true null null');
  expect(merge).toBe("merge false Can't merge into a remote branch null");
  expect(ff).toBe("ff false Can't fast-forward a remote branch null");
});

test('nothing for a branch on itself, or one that is not there', async () => {
  f = fixture();
  diverged(f);
  const session = await open(f.repo);
  expect(await session.dropPreview('feat', 'feat')).toBeNull();
  expect(await session.dropPreview('feat', 'nope')).toBeNull();
  expect(await session.dropPreview('nope', 'main')).toBeNull();
});

test("a pull's fetch counts as a fetch: the time is set and the PRs are asked again", async () => {
  f = fixture();
  const other = otherClone(f);
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'main');
  let asked = 0;
  const session = await open(f.repo, { refreshPrs: async () => void asked++ });
  expect(session.snapshot?.fetchedAt).toBeNull();
  expect(await session.pull('main', 'ff')).toMatchObject({ ok: true });
  expect(session.snapshot?.fetchedAt).toBeNumber();
  expect(asked).toBe(1);
});

test("a branch's commits say which were picked with -x, from one read of their messages", async () => {
  f = fixture();
  const picked = f.commit('on main', { 'p.txt': 'p\n' });
  sh(f.repo, 'checkout', '-q', '-b', 'feat', 'main~1');
  sh(f.repo, 'cherry-pick', '-x', picked);
  f.commit('plain', { 'q.txt': 'q\n' });
  sh(f.repo, 'checkout', '-q', 'main');
  const session = await open(f.repo);
  const detail = await session.branch('feat');
  expect(detail?.commits.map((commit) => [commit.subject, commit.pickedFrom])).toEqual([
    ['plain', null],
    ['on main', picked],
  ]);
});

test('a rebase that stops in another worktree says which', async () => {
  f = fixture();
  sh(f.repo, 'checkout', '-q', '-b', 'feat');
  f.commit('feat side', { 'README.md': 'feat\n' });
  sh(f.repo, 'checkout', '-q', 'main');
  f.commit('main side', { 'README.md': 'main\n' });
  const tree = join(f.dir, 'tree');
  sh(f.repo, 'worktree', 'add', '-q', tree, 'feat');
  const session = await open(f.repo);
  expect(await session.drop('feat', 'main', 'rebase')).toEqual({
    ok: false,
    code: 'conflicts',
    error: 'Stopped for conflicts in 1 file in tree.',
  });
});

test('a pull that stops for conflicts here says so, not git', async () => {
  f = fixture();
  const other = otherClone(f);
  f.commit('theirs', { 'README.md': 'theirs\n' }, other);
  sh(other, 'push', '-q', 'origin', 'main');
  f.commit('mine', { 'README.md': 'mine\n' });
  const session = await open(f.repo);
  expect(await session.pull('main', 'merge')).toEqual({
    ok: false,
    code: 'conflicts',
    error: 'Stopped for conflicts in 1 file.',
  });
});

test('merge and pull in a worktree that switched away since the snapshot refuse', async () => {
  f = fixture();
  pushedFeat(f);
  f.commit('main moved');
  const tree = join(f.dir, 'tree');
  sh(f.repo, 'worktree', 'add', '-q', tree, 'feat');
  // two sessions: the refresh after one write would see the switch
  const session = await open(f.repo);
  const other = await open(f.repo);
  sh(tree, 'switch', '-q', '-c', 'agent');
  const agent = sh(tree, 'rev-parse', 'HEAD').trim();
  expect(await session.drop('main', 'feat', 'merge')).toEqual({
    ok: false,
    error: "feat isn't checked out in that folder any more.",
  });
  expect(await other.pull('feat', 'merge')).toMatchObject({
    ok: false,
    error: "feat isn't checked out in that folder any more.",
  });
  expect(sh(tree, 'rev-parse', 'HEAD').trim()).toBe(agent);
});

test("a branch diff against a base the repository doesn't have is empty", async () => {
  f = fixture();
  pushedFeat(f);
  const session = await open(f.repo);
  expect(await session.diff({ kind: 'branch', base: 'nope', branch: 'feat', path: 'README.md' }, false)).toEqual({
    patch: null,
    reason: 'empty',
    lines: 0,
  });
});

test('pull: a failed fetch is the error; diverged, rebase puts mine on top of theirs', async () => {
  f = fixture();
  const other = otherClone(f);
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'main');
  f.commit('mine');
  const session = await open(f.repo);
  const url = sh(f.repo, 'remote', 'get-url', 'origin').trim();
  sh(f.repo, 'remote', 'set-url', 'origin', join(f.dir, 'nowhere'));
  expect(await session.pull('main', 'rebase')).toMatchObject({ ok: false });
  expect(sh(f.repo, 'log', '-1', '--format=%s').trim()).toBe('mine');
  sh(f.repo, 'remote', 'set-url', 'origin', url);
  expect(await session.pull('main', 'ff')).toMatchObject({ ok: false, code: 'diverged' });
  expect(await session.pull('main', 'rebase')).toMatchObject({ ok: true });
  expect(sh(f.repo, 'log', '-2', '--format=%s').trim().split('\n')).toEqual(['mine', 'theirs']);
});
