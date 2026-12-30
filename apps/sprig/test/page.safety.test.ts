// Git safety, as the reader meets it: every destructive action asks first in the bar (Cancel focused, the red
// button naming the action), nothing is called until it's answered, what would be lost needs a tick, and a
// delete git can take back offers Undo after. CLAUDE.md's Git safety rule.

import { afterAll, beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fixture, sh, type Fixture } from './helpers.ts';
import { $, $$, click, must, openPage, press, rightClick, text, until, type SprigPage } from './fixtures/page.ts';

let repo: Fixture;
let page: SprigPage;
let worktree: string;
beforeAll(async () => {
  repo = fixture();
  // nothing to lose: at main's own commit
  sh(repo.repo, 'branch', 'done');
  // protected by default, and on origin: Also on origin is turned off for it
  sh(repo.repo, 'branch', 'develop');
  sh(repo.repo, 'push', '--quiet', '-u', 'origin', 'develop');
  // a commit nowhere else: deleting it loses that commit
  sh(repo.repo, 'checkout', '--quiet', '-b', 'feat/lost');
  repo.commit('wip: only here', { 'lost.txt': 'lost\n' });
  sh(repo.repo, 'checkout', '--quiet', 'main');
  // a stash
  repo.write('README.md', 'hello\nhalf a thought\n');
  sh(repo.repo, 'stash', 'push', '--quiet', '-m', 'half a thought');
  // a worktree with a file it would lose
  worktree = join(repo.dir, 'wt');
  sh(repo.repo, 'worktree', 'add', '--quiet', '-b', 'wt-branch', worktree);
  repo.write('dirty.txt', 'not committed\n', worktree);
  page = await openPage(repo);
}, 30_000);
afterAll(async () => {
  await page.close();
  repo.cleanup();
});

const branchRow = (name: string) => $(`[data-part="sidebar-row"][data-branch="${name}"]`);
const question = () => text('[data-part="bar-confirm"] [data-part="banner-title"]');
const go = () => must('[data-part="bar-go"]') as HTMLButtonElement;
const branches = () =>
  page.core.state() && $$('[data-part="sidebar-row"][data-branch]').map((row) => row.dataset.branch);

async function openBranch(name: string) {
  await click(await until(() => branchRow(name), name + "'s row"));
  await until(() => text('[data-part="detail-title"]') === name, name + "'s detail");
}

test('Delete asks first: its question, Cancel focused, a red button that names it, and nothing run yet', async () => {
  await openBranch('done');
  const since = page.calls.length;
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete done?', 'the question');
  assert.equal(document.activeElement, must('[data-part="bar-cancel"]'), 'Cancel has the focus');
  assert.equal(go().dataset.variant, 'danger');
  assert.match(go().textContent ?? '', /^Delete/);
  assert.equal(go().disabled, false, 'nothing to lose: no tick asked');
  assert.equal($$('[data-part="bar-warning"]').length, 0);
  assert.ok(!page.callsSince(since).includes('repo:delete'), 'asking deletes nothing');
});

test('Esc answers no: the question goes and nothing is deleted', async () => {
  const since = page.calls.length;
  await press('Escape');
  await until(() => !$('[data-part="bar-confirm"]'), 'the question gone');
  assert.ok(!page.callsSince(since).includes('repo:delete'));
  assert.ok(branches().includes('done'));
});

test('Cancel answers no too', async () => {
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete done?', 'the question');
  const since = page.calls.length;
  await click('[data-part="bar-cancel"]');
  await until(() => !$('[data-part="bar-confirm"]'), 'the question gone');
  assert.deepEqual(page.callsSince(since), []);
});

test('⌘⏎ answers yes: the branch goes, and the result offers Undo', async () => {
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete done?', 'the question');
  const since = page.calls.length;
  await press('Enter', { metaKey: true });
  await until(() => $('[data-part="bar-over"] [data-part="bar-undo"]'), 'Undo, over the panes');
  assert.deepEqual(
    page.calls.slice(since).find(([name]) => name === 'repo:delete'),
    ['repo:delete', [page.core.state().active, 'done', false, false]],
    'not forced: it lost nothing',
  );
  await until(() => !branchRow('done'), 'the row gone');
});

test('Undo brings the branch back', async () => {
  const since = page.calls.length;
  await click('[data-part="bar-undo"]');
  await until(() => branchRow('done'), 'the row back');
  assert.ok(page.callsSince(since).includes('repo:undo'));
  assert.match(sh(repo.repo, 'branch', '--list', 'done'), /done/);
});

test('⌘Z takes the last result back while its Undo is offered', async () => {
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete done?', 'the question');
  await press('Enter', { metaKey: true });
  await until(() => $('[data-part="bar-undo"]') && !branchRow('done'), 'the branch gone, Undo offered');
  const since = page.calls.length;
  await press('z', { metaKey: true });
  await until(() => branchRow('done'), 'the row back');
  assert.ok(page.callsSince(since).includes('repo:undo'));
});

test('a branch with commits nowhere else: they are listed, and Delete waits for its tick', async () => {
  await openBranch('feat/lost');
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete feat/lost?', 'the question');
  assert.equal(text('[data-part="bar-warning"]'), 'Would lose 1 commit:');
  assert.match(text('[data-part="bar-more"] ul'), /wip: only here/);
  assert.equal(go().disabled, true, 'not until the tick');
  const since = page.calls.length;
  await press('Enter', { metaKey: true });
  assert.ok(!page.callsSince(since).includes('repo:delete'), '⌘⏎ does nothing while Delete waits');
  await click(
    $$('[data-part="bar-confirm"] [data-part="checkbox"]').find((tick) => tick.textContent === 'Delete anyway')!,
  );
  assert.equal(go().disabled, false);
  await click(go());
  await until(() => !branchRow('feat/lost'), 'the row gone');
  assert.deepEqual(
    page.calls
      .slice(since)
      .find(([name]) => name === 'repo:delete')?.[1]
      .slice(1),
    ['feat/lost', true, false],
    'forced: the reader ticked the loss',
  );
});

test("the checked-out branch can't be deleted", async () => {
  await openBranch('main');
  assert.equal((must('[aria-label="Delete branch…"]') as HTMLButtonElement).disabled, true);
});

test('a protected branch is deleted here only: Also on origin is turned off, and origin keeps it', async () => {
  await openBranch('develop');
  await click('[aria-label="Delete branch…"]');
  await until(() => question() === 'Delete develop?', 'the question');
  const onOrigin = must('[data-part="bar-confirm"] [data-part="checkbox"]');
  assert.equal(onOrigin.textContent, 'Also on origin');
  assert.equal(onOrigin.dataset.disabled, 'true');
  assert.equal(onOrigin.querySelector('input')!.disabled, true);
  const since = page.calls.length;
  await click(go());
  await until(() => !branchRow('develop'), 'the row gone');
  assert.deepEqual(
    page.calls
      .slice(since)
      .find(([name]) => name === 'repo:delete')?.[1]
      .slice(1),
    ['develop', false, false],
    'here only',
  );
  assert.match(sh(repo.origin, 'branch', '--list', 'develop'), /develop/);
});

test("the branch's menu asks the same question", async () => {
  await rightClick(must('[data-part="sidebar-row"][data-branch="done"]'));
  await click(
    await until(() => $$('[data-part="menu-item"]').find((item) => item.textContent?.startsWith('Delete')), 'Delete…'),
  );
  await until(() => question() === 'Delete done?', 'the question');
  await press('Escape');
  await until(() => !$('[data-part="bar-confirm"]'));
});

test('a closing menu keeps its rows while it fades', async () => {
  await rightClick(must('[data-part="sidebar-row"][data-branch="done"]'));
  await until(() => $('[data-part="menu"][data-open]'), 'the menu');
  await press('Escape');
  const menu = await until(() => $('[data-part="menu"][data-closed]'), 'the menu closed');
  assert.ok(
    [...menu.querySelectorAll<HTMLElement>('[data-part="menu-item"]')].some((item) =>
      item.textContent?.startsWith('Delete'),
    ),
    'its rows stay for the exit',
  );
});

test('dropping a stash asks first, naming it; Drop drops it', async () => {
  const row = await until(
    () => $$('[data-part="sidebar-row"]').find((each) => each.textContent?.includes('half a thought')),
    'the stash',
  );
  await click(row);
  await click(await until(() => $('[aria-label="Drop stash…"]'), 'its Drop'));
  await until(() => /^Drop stash ".*half a thought"\?$/.test(question()), 'the question');
  assert.match(go().textContent ?? '', /^Drop/);
  const since = page.calls.length;
  await click(go());
  await until(
    () =>
      page.core.state() &&
      !$$('[data-part="sidebar-row"]').some((each) => each.textContent?.includes('half a thought')),
    'the stash gone',
  );
  assert.ok(page.callsSince(since).includes('repo:dropStash'));
  assert.equal(sh(repo.repo, 'stash', 'list').trim(), '');
});

test('removing a worktree with uncommitted files lists them and waits for its tick', async () => {
  const row = await until(
    () => $$('[data-part="sidebar-row"]:not([data-branch])').find((each) => each.textContent?.startsWith('wt')),
    'the worktree',
  );
  await click(row);
  await click(await until(() => $('[aria-label="Remove worktree…"]'), 'its Remove'));
  await until(() => question().startsWith('Remove worktree'), 'the question');
  assert.equal(text('[data-part="bar-warning"]'), 'Would lose 1 uncommitted file:');
  assert.match(text('[data-part="bar-more"] ul'), /dirty\.txt/);
  assert.equal(go().disabled, true);
  await click(
    $$('[data-part="bar-confirm"] [data-part="checkbox"]').find((tick) => tick.textContent === 'Remove anyway')!,
  );
  const since = page.calls.length;
  await click(go());
  await until(() => page.callsSince(since).includes('repo:removeWorktree'), 'the call');
  assert.deepEqual(
    page.calls
      .slice(since)
      .find(([name]) => name === 'repo:removeWorktree')?.[1]
      .slice(1),
    [worktree, true],
  );
  await until(() => !sh(repo.repo, 'worktree', 'list').includes(worktree), 'the worktree gone');
}, 30_000);

test('a paused rebase: Abort asks first, saying what is lost; yes aborts it', async () => {
  sh(repo.repo, 'checkout', '--quiet', '-b', 'clash');
  repo.commit('clash: here', { 'README.md': 'one side\n' });
  sh(repo.repo, 'checkout', '--quiet', 'main');
  repo.commit('clash: there', { 'README.md': 'the other side\n' });
  sh(repo.repo, 'checkout', '--quiet', 'clash');
  try {
    sh(repo.repo, 'rebase', 'main');
  } catch {
    // the conflict: what pauses it
  }
  await until(() => $('[data-part="bar"] [data-kind="paused"]'), 'the paused rebase', 15_000);
  const since = page.calls.length;
  await click($$('[data-kind="paused"] button').find((button) => button.textContent === 'Abort')!);
  await until(() => question() === 'Abort the rebase?', 'the question');
  assert.match(text('[data-part="bar-confirm"] [data-part="banner-text"]'), /Resolved conflicts are lost/);
  assert.ok($('[data-part="bar-over"] [data-part="bar-confirm"]'), 'the question lies over the panes');
  assert.ok($('[data-kind="paused"]') && !$('[data-part="bar-over"] [data-kind="paused"]'), 'its row keeps its room');
  assert.ok(!page.callsSince(since).includes('repo:operation'));
  await click(go());
  await until(() => !$('[data-kind="paused"]'), 'the rebase gone', 15_000);
  assert.deepEqual(
    page.calls
      .slice(since)
      .find(([name]) => name === 'repo:operation')?.[1]
      .slice(1),
    ['abort'],
  );
}, 30_000);
