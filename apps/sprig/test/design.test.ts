// The design system's rules (@quiver/ui's check.ts), held over sprig's page: a stylesheet or a class takes its
// colors, type sizes, spaces, radii, shadows, layers and timings from @quiver/ui's tokens, and writes none of its
// own.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { designFailures, missingCss, nativeTitles, readDesign, undrawnParts } from '@quiver/ui/check.ts';
import { bundlePage } from '@quiver/ui/bundle.ts';

const ROOT = join(import.meta.dirname, '..');

const design = readDesign({ root: ROOT, folders: ['src/app', 'src/ui'] });

test('the stylesheets and class strings were found', () => {
  assert.ok(design.declarations.length > 150, `only ${design.declarations.length} declarations read`);
  // a floor that catches a reading gone wrong; ChipSelect, Checkbox and TextField went to @quiver/ui
  assert.ok(design.classes.length > 350, `only ${design.classes.length} classes read`);
});

for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

// Styling is Tailwind's: only what utilities can't say has a stylesheet.
test("only Tailwind and sprig's own helpers have a stylesheet", () => {
  assert.deepEqual(design.stylesheets, ['src/app/app.css', 'src/ui/styles/tailwind.css']);
});

test('every data-part a selector names is drawn', () => {
  assert.deepEqual(undrawnParts(design), []);
});

test('no element of the page has a native title, but a frame', () => {
  assert.deepEqual(
    nativeTitles(design),
    [],
    "spread tipAttrs(text) (@quiver/ui's Tip.tsx) for the page's tooltip instead",
  );
});

test('every class gives CSS: a typo or a step off the scales would otherwise do nothing, silently', async () => {
  const { css } = await bundlePage(join(ROOT, 'src', 'app', 'main.tsx'));
  assert.deepEqual(missingCss(design, css), []);
}, 30_000);
