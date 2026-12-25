import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { changeRepoView, checkRepoView, readRepoView, REPO_VIEW_FILE } from '../src/cli-app/repoView.ts';
import { clearKinds, describeKinds } from '../src/cli-app/clear.ts';
import { checkView } from '../src/cli-app/review/settings.ts';

const repo = () => mkdtempSync(join(tmpdir(), 'lens-repo-view-'));

test("the panel as left in a repository: each change over what's kept, a dock's size only its own", () => {
  const root = repo();
  try {
    assert.deepEqual(readRepoView(root), {}, 'nothing kept: none');
    changeRepoView(root, { panelDock: 'right' });
    changeRepoView(root, { panelSize: { right: 640 } });
    changeRepoView(root, { panelSize: { bottom: 240 }, panelClosed: true });
    assert.deepEqual(readRepoView(root), {
      panelDock: 'right',
      panelSize: { right: 640, bottom: 240 },
      panelClosed: true,
    });
    assert.equal(JSON.parse(readFileSync(join(root, REPO_VIEW_FILE), 'utf8')).version, 1);
    // a broken file, or another version, is none
    writeFileSync(join(root, REPO_VIEW_FILE), '{"version":2,"panelDock":"right"}');
    assert.deepEqual(readRepoView(root), {});
    writeFileSync(join(root, REPO_VIEW_FILE), 'not json');
    assert.deepEqual(readRepoView(root), {});
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('only a dock lens has, a whole size in range, and a boolean check', () => {
  assert.deepEqual(checkRepoView({ panelDock: 'left', panelSize: { right: 50 }, panelClosed: 'yes' }).bad, [
    'panelDock',
    'panelClosed',
    'panelSize',
  ]);
  assert.deepEqual(checkRepoView({ panelSize: { top: 300 } }).bad, ['panelSize']);
  assert.deepEqual(checkRepoView({ panelSize: { bottom: 300.5 } }).bad, ['panelSize']);
  assert.deepEqual(checkRepoView({ panelSize: { bottom: 300 } }), { view: { panelSize: { bottom: 300 } }, bad: [] });
  // Settings' default dock is a view setting, the same in every repository
  assert.deepEqual(checkView({ panelDock: 'right' }), { view: { panelDock: 'right' }, bad: [] });
  assert.deepEqual(checkView({ panelDock: 'top' }).bad, ['panelDock']);
});

test("Clear's view kind removes the repository's panel layout, and nothing else", () => {
  const root = repo();
  try {
    const at = { root, key: null, reviewKey: null };
    const kind = () => describeKinds(at).find((info) => info.id === 'view')!;
    assert.deepEqual(kind().plans, { all: { count: 0, paths: [] } });
    changeRepoView(root, { panelDock: 'right' });
    mkdirSync(join(root, '.lens', 'marks'), { recursive: true });
    writeFileSync(join(root, '.lens', 'marks', 'diff@main.json'), '{}');
    assert.deepEqual(kind().plans, { all: { count: 1, paths: [REPO_VIEW_FILE] } });
    assert.deepEqual(clearKinds(at, { view: 'all' }), { view: { count: 1, paths: [REPO_VIEW_FILE] } });
    assert.deepEqual(readRepoView(root), {});
    assert.ok(readFileSync(join(root, '.lens', 'marks', 'diff@main.json'), 'utf8'), 'the marks stay');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
