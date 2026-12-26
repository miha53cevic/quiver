// A repository's session against a real one: its watcher, deletes and worktree cleanups here, and
// which leave an Undo.

import { afterEach, expect, test } from 'bun:test';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ignoredCount } from '../src/git/status.ts';
import { Watcher } from '../src/repo/watch.ts';
import { WATCH_TIMING, fixture, sh, until, type Fixture } from './helpers.ts';
import { open } from './session.ts';

let f: Fixture;
afterEach(() => f?.cleanup());

test('the watcher drops a burst git ignores, and refreshes for one it does not', async () => {
  f = fixture();
  f.write('.gitignore', 'dist/\n');
  f.write('dist/old.js', 'x');
  let changed = 0;
  const watcher = new Watcher(
    [{ path: f.repo, prefix: '' }],
    () => void changed++,
    (paths) => ignoredCount(f.repo, paths),
    WATCH_TIMING,
  );
  watcher.start();
  // FSEvents may still hand over the writes from before the start
  await Bun.sleep(300);
  changed = 0;
  f.write('dist/app.js', 'built');
  f.write('dist/app.js.map', 'built');
  await Bun.sleep(500);
  expect(changed).toBe(0);
  f.write('src.ts', 'mine');
  await until(() => changed > 0, 'the refresh');
  watcher.stop();
  expect(changed).toBe(1);
});

test('delete with a commit that landed after the question: refused, and the worktree is still there', async () => {
  f = fixture();
  sh(f.repo, 'branch', 'feat');
  const tree = join(f.dir, 'tree');
  sh(f.repo, 'worktree', 'add', '-q', tree, 'feat');
  const session = await open(f.repo);
  expect((await session.deletePreview('feat'))?.lost).toEqual([]);
  f.commit('an agent, meanwhile', undefined, tree);
  expect(await session.delete('feat', false, false)).toMatchObject({ ok: false });
  expect(existsSync(tree)).toBe(true);
  expect(sh(f.repo, 'branch', '--list', 'feat')).not.toBe('');
});

test('worktree cleanup with one locked worktree: the others go, and their branches can be undone', async () => {
  f = fixture();
  for (const name of ['a', 'b']) {
    sh(f.repo, 'switch', '-q', '-c', name, 'main');
    f.commit('on ' + name);
    sh(f.repo, 'switch', '-q', 'main');
    sh(f.repo, 'merge', '-q', '--no-ff', '--no-edit', name);
    sh(f.repo, 'worktree', 'add', '-q', join(f.dir, name), name);
  }
  sh(f.repo, 'worktree', 'lock', join(f.dir, 'a'));
  const session = await open(f.repo);
  const result = await session.cleanWorktrees([join(f.dir, 'a'), join(f.dir, 'b')], true);
  expect(result.ok && result.message).toBe('Removed 1 worktree and 1 branch · a failed');
  expect(existsSync(join(f.dir, 'a'))).toBe(true);
  expect(existsSync(join(f.dir, 'b'))).toBe(false);
  expect(await session.undo(result.ok ? result.undo! : 0)).toMatchObject({ ok: true });
  expect(sh(f.repo, 'branch', '--list', 'b')).not.toBe('');
});

test("worktree cleanup whose branch can't be deleted: the worktree goes, and the result names the branch", async () => {
  f = fixture();
  sh(f.repo, 'switch', '-q', '-c', 'b', 'main');
  f.commit('on b');
  sh(f.repo, 'switch', '-q', 'main');
  sh(f.repo, 'merge', '-q', '--no-ff', '--no-edit', 'b');
  sh(f.repo, 'worktree', 'add', '-q', join(f.dir, 'b'), 'b');
  const session = await open(f.repo);
  // another git holding the branch's lock
  writeFileSync(join(f.repo, '.git', 'refs', 'heads', 'b.lock'), '');
  const result = await session.cleanWorktrees([join(f.dir, 'b')], true);
  expect(result).toMatchObject({ ok: true, message: 'Removed 1 worktree · branch b failed', undo: null });
  expect(existsSync(join(f.dir, 'b'))).toBe(false);
  expect(sh(f.repo, 'branch', '--list', 'b')).not.toBe('');
});

test('create and switch offers no Undo; create alone does', async () => {
  f = fixture();
  const session = await open(f.repo);
  expect(await session.create('switched', 'main', true)).toMatchObject({ ok: true, undo: null });
  const made = await session.create('made', 'main', false);
  expect(made.ok && made.undo).toBeNumber();
});
