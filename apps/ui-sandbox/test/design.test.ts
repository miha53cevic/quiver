// The design system's rules (@quiver/ui's check.ts), held over the sandbox's page: it takes its colors, sizes,
// spaces, radii, shadows, layers and timings from the tokens, as every app does.
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { designFailures, missingCss, nativeTitles, readDesign, undrawnParts } from '@quiver/ui/check.ts';
import { bundlePage } from '@quiver/ui/bundle.ts';

/** The sandbox's page, bundled for happy-dom (the server never does: Bun's dev server bundles the HTML import) */
const PAGE = join(import.meta.dirname, '..', 'src', 'page', 'main.tsx');

const ROOT = join(import.meta.dirname, '..');
const design = readDesign({ root: ROOT, folders: ['src/page', 'src/ui'] });

test('the stylesheets and class strings were found', () => {
  assert.ok(design.classes.length > 300, `only ${design.classes.length} classes read`);
});

for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

test('only Tailwind has a stylesheet', () => {
  assert.deepEqual(design.stylesheets, ['src/ui/styles/tailwind.css']);
});

test('every data-part a selector names is drawn', () => {
  assert.deepEqual(undrawnParts(design), []);
});

test('no element has a native title, but a frame', () => {
  assert.deepEqual(nativeTitles(design), [], "spread tipAttrs(text) (@quiver/ui's Tip.tsx) instead");
});

test('every class gives CSS: a typo or a step off the scales would otherwise do nothing, silently', async () => {
  const { css } = await bundlePage(PAGE);
  assert.deepEqual(missingCss(design, css), []);
}, 30_000);
