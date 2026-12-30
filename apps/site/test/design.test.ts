// The design system's rules (@quiver/ui's check.ts), held over the site's page, as in every app.
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { bundlePage } from '@quiver/ui/bundle.ts';
import { designFailures, missingCss, nativeTitles, readDesign, undrawnParts } from '@quiver/ui/check.ts';

const ROOT = join(import.meta.dirname, '..');
const design = readDesign({ root: ROOT, folders: ['src/page', 'src/ui'] });

test('the class strings were found', () => {
  assert.ok(design.classes.length > 80, `only ${design.classes.length} classes read`);
});

for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

test('only Tailwind has a stylesheet', () => {
  assert.deepEqual(design.stylesheets, ['src/ui/styles/tailwind.css']);
});

test('every data-part a selector names is drawn, and no element has a native title', () => {
  assert.deepEqual(undrawnParts(design), []);
  assert.deepEqual(nativeTitles(design), []);
});

test('every class gives CSS', async () => {
  const { css } = await bundlePage(join(ROOT, 'src/page/main.tsx'));
  assert.deepEqual(missingCss(design, css), []);
}, 30_000);
