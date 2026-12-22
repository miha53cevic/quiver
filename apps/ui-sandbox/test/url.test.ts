import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readView, viewQuery } from '../src/page/url.ts';

test('a URL names the view; what it names wrong falls back', () => {
  assert.deepEqual(readView(''), { theme: 'andromeda-italic', zoom: 100, compare: null, bare: false });
  assert.deepEqual(readView('?theme=github-light&zoom=110&compare=monokai&bare'), {
    theme: 'github-light',
    zoom: 110,
    compare: 'monokai',
    bare: true,
  });
  assert.deepEqual(readView('?theme=nope&zoom=105&compare=nope'), {
    theme: 'andromeda-italic',
    zoom: 100,
    compare: null,
    bare: false,
  });
});

test('a view writes only what differs from the default, and reads back the same', () => {
  assert.equal(viewQuery(readView('')), '');
  const view = { theme: 'monokai', zoom: 125, compare: 'github-light', bare: true };
  assert.equal(viewQuery(view), '?theme=monokai&zoom=125&compare=github-light&bare');
  assert.deepEqual(readView(viewQuery(view)), view);
});
