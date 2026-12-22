// Open in editor's command is @quiver/tools' (its own tests); lens checks the setting that picks the editor.
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { checkView } from '../src/cli-app/summary/settings.ts';

test('the editor view setting: one lens knows, or null; anything else is bad', () => {
  assert.deepEqual(checkView({ editor: 'cursor' }), { view: { editor: 'cursor' }, bad: [] });
  assert.deepEqual(checkView({ editor: null }), { view: { editor: null }, bad: [] });
  assert.deepEqual(checkView({ editor: 'vim' }), { view: {}, bad: ['editor'] });
});
