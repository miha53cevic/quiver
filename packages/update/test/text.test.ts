// What an app's update row says in each of its updater's states.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { ago, installCommand, textParts, updateText, type UpdateState } from '../src/update.ts';

const NOW = Date.parse('2026-06-01T12:00:00Z');
const at = (state: UpdateState, more: Partial<Parameters<typeof updateText>[1]> = {}) =>
  updateText(state, { app: 'demo', version: '1.2.0', checkedAt: null, daily: true, now: NOW, ...more });

test('each state: its title, its line, and what the row offers', () => {
  assert.deepEqual(at({ kind: 'source' }), {
    title: 'demo 1.2.0',
    line: 'Running from a checkout: `git pull` updates it.',
    command: null,
    busy: null,
    action: null,
  });
  assert.equal(at({ kind: 'unsupported' }).action, null, "a build that can't update offers nothing");
  assert.deepEqual(at({ kind: 'idle' }).action, { kind: 'check', label: 'Check for updates' });
  assert.match(at({ kind: 'idle' }).line, /once a day/);
  assert.match(at({ kind: 'idle' }, { daily: false }).line, /when you ask, and nothing more/);
  assert.equal(at({ kind: 'checking' }).busy, 'Checking…');
  assert.equal(at({ kind: 'checking' }).action, null);
  const current = at({ kind: 'current' }, { checkedAt: NOW - 5 * 60_000 });
  assert.equal(current.title, 'Up to date');
  assert.equal(current.line, 'demo 1.2.0 is the latest release. Checked 5 min ago.');
  assert.deepEqual(current.action, { kind: 'check', label: 'Check again' });
  assert.equal(at({ kind: 'current' }).line, 'demo 1.2.0 is the latest release.', 'never checked: no time');
  assert.equal(at({ kind: 'failed', label: "Couldn't check", detail: 'offline' }).title, "Couldn't check");
});

test("an update offered: its button, or the command when the app can't replace itself; its download's progress", () => {
  const offered = { kind: 'available', version: '1.3.0', folder: '/Applications', notes: null } as const;
  const apply = at({ ...offered, canApply: true }, { restartNote: 'A run stops.' });
  assert.equal(apply.title, 'demo 1.3.0 is available');
  assert.equal(apply.line, 'demo restarts and reopens your tabs as they were. A run stops.');
  assert.deepEqual(apply.action, { kind: 'apply', label: 'Update and restart' });
  assert.equal(apply.command, null);
  const stuck = at({ ...offered, canApply: false });
  assert.equal(stuck.action, null);
  assert.equal(stuck.command, installCommand('demo'));
  assert.deepEqual(
    textParts(stuck.line).filter((part) => part.code),
    [{ text: '/Applications', code: true }],
  );
  assert.equal(at({ kind: 'applying', version: '1.3.0', progress: 0.416 }).busy, 'Downloading… 42%');
  assert.equal(at({ kind: 'applying', version: '1.3.0', progress: null }).busy, 'Downloading…');
});

test('ago: as a person says it', () => {
  assert.equal(ago(NOW - 10_000, NOW), 'just now');
  assert.equal(ago(NOW - 3 * 3_600_000, NOW), '3h ago');
  assert.equal(ago(NOW - 30 * 3_600_000, NOW), 'yesterday');
  assert.equal(ago(NOW - 4 * 86_400_000, NOW), '4 days ago');
  assert.equal(ago(NOW + 60_000, NOW), 'just now', 'a clock behind');
});

test('textParts: words and code in order', () => {
  assert.deepEqual(textParts('run `git pull` now'), [
    { text: 'run ', code: false },
    { text: 'git pull', code: true },
    { text: ' now', code: false },
  ]);
});
