// The tab strip: each tab names its repository and branch; ⌘1–9 pick one, ⌘ held shows their numbers; a new tab
// is Start, with Open and the recent repositories; a closed tab goes once the main process says so, and the last
// one leaves Start.

import { afterAll, beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { fireEvent } from '@testing-library/dom';
import { fixture, type Fixture } from './helpers.ts';
import { $, $$, click, must, openPage, press, tick, until, type SprigPage } from './fixtures/page.ts';

let repo: Fixture;
let page: SprigPage;
beforeAll(async () => {
  repo = fixture();
  page = await openPage(repo);
}, 30_000);
afterAll(async () => {
  await page.close();
  repo.cleanup();
});

const tabs = () => $$('[data-part="window-tabs"] [role="tablist"] [data-part="tab"]');
const front = () => tabs().findIndex((tab) => tab.hasAttribute('data-active'));
const state = () => page.core.state();

test("the repository's tab: its folder's name and its branch, in front", async () => {
  assert.equal(tabs().length, 1);
  await until(() => tabs()[0]!.textContent?.includes('main'), 'the branch');
  assert.match(tabs()[0]!.textContent ?? '', /^repo/);
  assert.equal(front(), 0);
});

test('New tab opens Start in front, with Open and the repository opened before', async () => {
  const since = page.calls.length;
  await click('[aria-label="New tab"]');
  await until(() => tabs().length === 2 && front() === 1, 'the new tab in front');
  assert.deepEqual(page.callsSince(since).slice(0, 1), ['app:newTab']);
  await until(() => $('[data-part="start"]'), 'Start');
  assert.deepEqual(
    $$('[data-part="start"] [data-part="recent-open"] span span:first-child').map((name) => name.textContent),
    ['repo'],
  );
});

test('Start: Open asks for a folder; a recent opens; its ✕ forgets it', async () => {
  let since = page.calls.length;
  await click(
    [...$$('[data-part="start"] button')].find((button) => button.textContent?.includes('Open a repository'))!,
  );
  assert.deepEqual(page.callsSince(since), ['app:openFolder']);
  since = page.calls.length;
  await click('[aria-label="Forget repo"]');
  assert.deepEqual(page.calls.slice(since), [['app:forgetRecent', [repo.repo]]]);
  await until(() => !$('[data-part="start"] [data-part="recents"]'), 'the recent forgotten');
});

test('⌘1 and ⌘9 pick the first tab and the last', async () => {
  await press('1', { metaKey: true });
  await until(() => front() === 0, 'the first tab');
  assert.equal(state().active, state().tabs[0]!.id);
  await press('9', { metaKey: true });
  await until(() => front() === 1, 'the last tab');
  await press('5', { metaKey: true });
  await tick();
  assert.equal(front(), 1, 'no fifth tab: nothing changes');
});

test('⌘ held shows each tab’s number; let go, they go', async () => {
  await press('Meta', { metaKey: true });
  await until(() => $('[role="tablist"][data-hints]'), 'the hints');
  assert.deepEqual(
    $$('[role="tablist"] [data-part="kbd-combo"]').map((hint) => hint.textContent),
    ['1', '2'],
  );
  fireEvent.keyUp(window, { key: 'Meta' });
  await until(() => !$('[role="tablist"][data-hints]'), 'the hints gone');
});

test('a click on a tab picks it', async () => {
  await click(tabs()[0]!.querySelector('[data-part="tab-main"]')!);
  await until(() => front() === 0 && state().active === state().tabs[0]!.id, 'the first tab in front');
});

test('Settings covers the tabs; a click on one closes it and picks it', async () => {
  await click('[aria-label="Settings"]');
  await until(() => $('[data-part="settings"]'), 'Settings');
  assert.equal(front(), -1);
  await click(tabs()[1]!.querySelector('[data-part="tab-main"]')!);
  await until(() => !$('[data-part="settings"]') && front() === 1, 'the tab, Settings closed');
});

test('a closed tab stays until the main process answers, then goes', async () => {
  const release = page.hold('app:closeTab');
  const since = page.calls.length;
  await click(tabs()[1]!.querySelector('[data-part="tab-close"]')!);
  await until(() => page.callsSince(since).includes('app:closeTab'), 'the close call');
  assert.equal(tabs().length, 2, 'held: still there');
  release();
  await until(() => tabs().length === 1, 'the tab gone');
  assert.equal(state().tabs.length, 1);
  assert.equal(front(), 0);
});

test('closing the last tab leaves Start in its place', async () => {
  await click(must('[role="tablist"] [data-part="tab"] [data-part="tab-close"]'));
  await until(() => $('[data-part="start"]'), 'Start');
  assert.equal(tabs().length, 1);
  assert.equal(state().tabs[0]!.root, null);
});
