// A repository's session against a real origin: pushes and what a force push would take, deletes on
// origin and what they'd lose, and where a teammate's push changes the answer.

import { afterEach, expect, test } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, sh, type Fixture } from './helpers.ts';
import { fixFromDevelop, open, otherClone, pushedFeat } from './session.ts';

let f: Fixture;
afterEach(() => f?.cleanup());

test('a push origin rejects: the force question lists what origin has, and the force push goes', async () => {
  f = fixture();
  const other = otherClone(f);
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'main');
  f.commit('mine');
  const session = await open(f.repo);
  expect(await session.push('main', false, null)).toMatchObject({ ok: false, code: 'force' });
  const preview = await session.pushPreview('main');
  expect(preview?.force).toBe(true);
  expect(preview?.lost).toHaveLength(1);
  expect(preview?.lost[0]).toContain('theirs');
  expect(await session.push('main', true, preview!.originSha)).toMatchObject({ ok: true });
});

test('delete also on origin: commits only there are what it would lose, and it asks for force', async () => {
  f = fixture();
  pushedFeat(f);
  const session = await open(f.repo);
  const preview = await session.deletePreview('feat');
  expect(preview?.lost).toEqual([]);
  expect(preview?.lostWithOrigin).toHaveLength(1);
  expect(preview?.lostWithOrigin[0]).toContain('on feat');
  expect(await session.delete('feat', false, true)).toMatchObject({ ok: false });
  expect(sh(f.origin, 'branch', '--list', 'feat')).not.toBe('');
  expect(await session.delete('feat', true, true)).toMatchObject({ ok: true });
  expect(sh(f.origin, 'branch', '--list', 'feat')).toBe('');
});

test('a protected branch is deleted here only: an origin delete is refused before anything goes', async () => {
  f = fixture();
  pushedFeat(f);
  const session = await open(f.repo, { protectedBranches: () => ['feat'] });
  expect(await session.deletePreview('feat')).toMatchObject({ protected: true, onOrigin: true });
  expect(await session.delete('feat', true, true)).toMatchObject({
    ok: false,
    error: "feat is protected: origin's copy stays.",
  });
  expect(sh(f.repo, 'branch', '--list', 'feat')).not.toBe('');
  expect(sh(f.origin, 'branch', '--list', 'feat')).not.toBe('');
  expect(await session.delete('feat', true, false)).toMatchObject({ ok: true, message: 'Deleted feat' });
  expect(sh(f.repo, 'branch', '--list', 'feat')).toBe('');
  expect(sh(f.origin, 'branch', '--list', 'feat')).not.toBe('');
});

test('delete also on origin: a merged PR is no loss', async () => {
  f = fixture();
  pushedFeat(f);
  const pr = {
    number: 1,
    state: 'merged' as const,
    base: 'main',
    head: sh(f.repo, 'rev-parse', 'feat').trim(),
    url: '',
  };
  const session = await open(f.repo, { prs: () => new Map([['feat', pr]]) });
  expect(session.snapshot?.branches.find((branch) => branch.name === 'feat')?.state).toBe('merged');
  expect((await session.deletePreview('feat'))?.lostWithOrigin).toEqual([]);
});

test("an upstream by another name isn't the branch's copy: delete and the cleanup leave origin's develop", async () => {
  f = fixture();
  fixFromDevelop(f);
  const session = await open(f.repo);
  expect((await session.deletePreview('fix'))?.onOrigin).toBe(false);
  expect(await session.delete('fix', true, true)).toMatchObject({ ok: true, message: 'Deleted fix' });
  expect(sh(f.origin, 'branch', '--list', 'develop')).not.toBe('');
});

test("a push of a branch tracking another name doesn't ask to force", async () => {
  f = fixture();
  fixFromDevelop(f);
  sh(f.repo, 'checkout', '-q', 'main');
  const other = otherClone(f);
  sh(other, 'checkout', '-q', 'develop');
  f.commit('more on develop', undefined, other);
  sh(other, 'push', '-q', 'origin', 'develop');
  sh(f.repo, 'fetch', '-q');
  const session = await open(f.repo);
  expect(session.snapshot?.branches.find((branch) => branch.name === 'fix')).toMatchObject({ ahead: 1, behind: 1 });
  expect((await session.pushPreview('fix'))?.force).toBe(false);
});

test('origin refusing the delete keeps the local Undo', async () => {
  f = fixture();
  pushedFeat(f);
  writeFileSync(join(f.origin, 'hooks', 'pre-receive'), '#!/bin/sh\necho "no deletes" >&2\nexit 1\n', { mode: 0o755 });
  const session = await open(f.repo);
  const result = await session.delete('feat', true, true);
  expect(result).toMatchObject({ ok: true });
  expect(result.ok && result.message).toStartWith('Deleted feat · origin kept it');
  expect(sh(f.origin, 'branch', '--list', 'feat')).not.toBe('');
  expect(await session.undo(result.ok ? result.undo! : 0)).toMatchObject({ ok: true });
  expect(sh(f.repo, 'branch', '--list', 'feat')).not.toBe('');
});

test('a force push takes only what its question listed: a fetch since makes it ask again', async () => {
  f = fixture();
  const other = otherClone(f);
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'main');
  f.commit('mine');
  sh(f.repo, 'fetch', '-q');
  const session = await open(f.repo);
  const preview = await session.pushPreview('main');
  expect(preview?.lost).toHaveLength(1);
  // while the question is open: a teammate pushes, and a fetch brings it in
  f.commit('theirs, later', undefined, other);
  sh(other, 'push', '-q', 'origin', 'main');
  sh(f.repo, 'fetch', '-q');
  expect(await session.push('main', true, preview!.originSha)).toMatchObject({ ok: false, code: 'force' });
  expect(sh(f.origin, 'log', '-1', '--format=%s', 'main').trim()).toBe('theirs, later');
  const again = await session.pushPreview('main');
  expect(again?.lost).toHaveLength(2);
  expect(await session.push('main', true, again!.originSha)).toMatchObject({ ok: true });
});

test('delete on origin, where it was last fetched: both go', async () => {
  f = fixture();
  pushedFeat(f);
  // merged, so nothing is lost and no force is needed
  sh(f.repo, 'merge', '-q', '--no-ff', '--no-edit', 'feat');
  const session = await open(f.repo);
  const result = await session.delete('feat', false, true);
  expect(result).toMatchObject({ ok: true, message: 'Deleted feat and on origin' });
  expect(sh(f.origin, 'branch', '--list', 'feat')).toBe('');
});

test("delete on origin after a teammate's push it hasn't fetched: origin keeps it, the local delete has its Undo", async () => {
  f = fixture();
  pushedFeat(f);
  const other = otherClone(f);
  sh(other, 'switch', '-q', 'feat');
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'feat');
  const session = await open(f.repo);
  const result = await session.delete('feat', true, true);
  expect(result.ok && result.message).toBe('Deleted feat · origin has new commits on it, so it stays');
  expect(sh(f.origin, 'log', '-1', '--format=%s', 'feat').trim()).toBe('theirs');
  expect(await session.undo(result.ok ? result.undo! : 0)).toMatchObject({ ok: true });
});

test("publishing a name origin already has: the force question lists origin's commits and leases against them", async () => {
  f = fixture();
  const other = otherClone(f);
  sh(other, 'switch', '-q', '-c', 'feat');
  f.commit('theirs', undefined, other);
  sh(other, 'push', '-q', 'origin', 'feat');
  sh(f.repo, 'switch', '-q', '-c', 'feat');
  f.commit('mine');
  const session = await open(f.repo);
  // origin/feat not fetched yet: origin refuses, and the question that follows lists what it has
  expect(await session.push('feat', false, null)).toMatchObject({ ok: false, code: 'force' });
  const preview = await session.pushPreview('feat');
  expect(preview?.force).toBe(true);
  expect(preview?.lost).toHaveLength(1);
  expect(preview?.lost[0]).toContain('theirs');
  expect(preview?.originSha).toBe(sh(f.origin, 'rev-parse', 'feat').trim());
  expect(await session.push('feat', true, preview!.originSha)).toMatchObject({ ok: true });
  expect(sh(f.origin, 'log', '-1', '--format=%s', 'feat').trim()).toBe('mine');
});
