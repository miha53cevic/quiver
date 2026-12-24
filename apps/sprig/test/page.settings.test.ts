// Settings, opened from the strip's gear: each control sends its setting, the app's new state shows it, and the
// pages say what git, gh and the updater are doing.

import { afterAll, beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { fireEvent } from '@testing-library/dom';
import { fixture, type Fixture } from './helpers.ts';
import { $, $$, click, must, openPage, press, text, tick, until, type SprigPage } from './fixtures/page.ts';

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

/** The setting calls made since `since`: [key, value] */
const settingCalls = (since: number) =>
  page.calls.slice(since).flatMap(([name, args]) => (name === 'app:setSetting' ? [args] : []));
const nav = (label: string) => $$('[data-part="settings-nav"]').find((row) => row.textContent === label)!;
const setting = <K extends keyof ReturnType<SprigPage['core']['state']>['settings']>(key: K) =>
  page.core.state().settings[key];

test('the gear opens Settings over the tabs, on this repository’s page; no tab is in front', async () => {
  await click('[aria-label="Settings"]');
  await until(() => $('[data-part="settings"]'), 'Settings');
  assert.equal(must('[aria-label="Settings"]').getAttribute('aria-pressed'), 'true');
  assert.equal($$('[data-part="window-tabs"] [data-part="tab"][data-active]').length, 0);
  assert.deepEqual(
    $$('[data-part="settings-nav"]').map((row) => row.textContent),
    ['General', 'Integrations', 'Updates', 'repo'],
  );
  assert.ok(nav('repo').hasAttribute('data-selected'), 'a repository open: its own page first');
});

test('General: the text size steps through the UI sizes, and its value goes back to 100%', async () => {
  await click(nav('General'));
  const since = page.calls.length;
  await click('[aria-label="Text size"] [aria-label="Bigger"]');
  await until(() => setting('uiZoom') === 110, 'the new zoom');
  assert.deepEqual(settingCalls(since), [['uiZoom', 110]]);
  await until(() => text('[aria-label="Text size"]').includes('110%'), 'the stepper to show it');
  await click('[aria-label="Text size"] [aria-label="Back to 100%"]');
  await until(() => setting('uiZoom') === 100, 'the zoom back at 100');
  assert.deepEqual(page.platform.zooms.slice(-2), [1.1, 1], 'the window zoomed, then back');
});

test('General: the code size, "same as the text" stored as none', async () => {
  const since = page.calls.length;
  await click('[aria-label="Code size"] [aria-label="Bigger"]');
  await until(() => setting('codeSize') !== null, 'a code size');
  await click('[aria-label="Code size"] [aria-label="Same as the text"]');
  await until(() => setting('codeSize') === null, 'the code size back to the text’s');
  assert.equal(settingCalls(since).at(-1)?.[1], null);
});

test('General: the editor and the auto-fetch are one pick each', async () => {
  const since = page.calls.length;
  await click('[aria-label="Editor"] [data-value="zed"]');
  await until(() => setting('editor') === 'zed', 'the editor');
  await until(() => must('[aria-label="Editor"] [data-value="zed"]').getAttribute('aria-pressed') === 'true');
  await click('[aria-label="Auto-fetch"] [data-value="5"]');
  await until(() => setting('fetchMinutes') === 5, 'the fetch interval');
  assert.deepEqual(settingCalls(since), [
    ['editor', 'zed'],
    ['fetchMinutes', 5],
  ]);
});

test('General: Keyboard shortcuts shows every key, in its groups; Esc closes it and leaves Settings', async () => {
  const row = $$('[data-part="setting"]').find((each) => each.textContent?.startsWith('Keyboard shortcuts'))!;
  await click(row.querySelector('button')!);
  await until(() => $('[data-part="keys"][data-open]'), 'the keys dialog');
  assert.deepEqual(
    $$('[data-part="keys"] [data-part="key-group"] h3').map((heading) => heading.textContent),
    ['Tabs', 'The repository', 'The bar', 'The app'],
  );
  assert.ok($$('[data-part="keys"] [data-part="key-row"]').some((each) => each.textContent?.includes('⌘⇧F')));
  fireEvent.keyDown(document.activeElement ?? must('[data-part="keys"]'), { key: 'Escape' });
  await until(() => !$('[data-part="keys"][data-open]'), 'the dialog closed');
  assert.ok($('[data-part="settings"]'), 'Settings stays');
});

test('General: a protected branch added by its name, taken off by its ✕', async () => {
  const field = must('[role="combobox"][aria-label="Protected branches"]') as HTMLInputElement;
  // typed, as a keyboard does: Base UI reads an input with no inputType as an autofill, and opens no list for it
  field.focus();
  fireEvent.input(field, { target: { value: 'release' }, inputType: 'insertText' });
  fireEvent.keyDown(field, { key: 'Enter' });
  await tick();
  await until(() => setting('protectedBranches').includes('release'), 'the branch protected');
  const before = setting('protectedBranches').length;
  await click('[aria-label="Remove release"]');
  await until(() => setting('protectedBranches').length === before - 1, 'the branch unprotected');
});

test('Integrations: git found, with its path; gh off says so and offers nothing to run', async () => {
  await click(nav('Integrations'));
  const git = $$('[data-part="setting"]').find((row) => row.textContent?.startsWith('git'))!;
  assert.match(git.textContent ?? '', /Found/);
  assert.match(git.textContent ?? '', /\/git/, 'its path');
  const gh = $$('[data-part="setting"]').find((row) => row.textContent?.includes('GitHub CLI'))!;
  assert.match(gh.textContent ?? '', /Off/);
  assert.equal(gh.querySelectorAll('[data-part="copy-cmd"]').length, 0);
  assert.equal(must('[role="switch"]').getAttribute('aria-checked'), 'false');
});

test('Integrations: Use gh sends its switch; a gh not signed in offers its command and a check', async () => {
  const since = page.calls.length;
  await click('[role="switch"]');
  await until(() => setting('useGh'), 'gh on');
  assert.deepEqual(settingCalls(since), [['useGh', true]]);
  await until(() => text('[data-part="copy-cmd-text"]') === 'gh auth login', 'the sign-in command');
  const gh = $$('[data-part="setting"]').find((row) => row.textContent?.includes('GitHub CLI'))!;
  assert.match(gh.textContent ?? '', /Installed, not signed in/);
  const recheck = page.calls.length;
  await click([...gh.querySelectorAll('button')].find((button) => button.textContent === 'Check again')!);
  assert.deepEqual(page.callsSince(recheck), ['app:recheckGh']);
  await click('[role="switch"]');
  await until(() => !setting('useGh'), 'gh off again');
});

test('Updates: a checkout says git pull updates it, and offers no check', async () => {
  await click(nav('Updates'));
  assert.equal(text('[data-part="update-line"]'), 'Running from a checkout: git pull updates it.');
  assert.equal(must('[data-part="update-line"] code').textContent, 'git pull');
  const row = must('[data-part="update-line"]').closest('[data-part="setting"]')!;
  assert.match(row.textContent ?? '', /^sprig 1\.0\.0/);
  assert.equal(row.querySelectorAll('button').length, 0);
});

test('Updates: Check daily sends its switch', async () => {
  const since = page.calls.length;
  const before = setting('dailyUpdateCheck');
  await click('[role="switch"][aria-label="Check daily"]');
  await until(() => setting('dailyUpdateCheck') !== before, 'the setting');
  assert.deepEqual(settingCalls(since), [['dailyUpdateCheck', !before]]);
});

test('Esc closes Settings; the tab is in front again', async () => {
  await press('Escape');
  await until(() => !$('[data-part="settings"]'), 'Settings to close');
  assert.equal($$('[data-part="window-tabs"] [data-part="tab"][data-active]').length, 1);
});
