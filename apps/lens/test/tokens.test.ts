// The design system's rules (@quiver/ui's check.ts), held over lens's pages: a stylesheet or a class takes its
// colors, type sizes, spaces, radii, shadows, layers and timings from @quiver/ui's tokens, and writes none of its
// own. Then what only lens has: its stylesheets, its code size, and the CSS its own pages bundle.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { designFailures, missingCss, readDesign, undrawnParts } from '@quiver/ui/check.ts';
import { CODE_SIZE_DEFAULT } from '../src/viewer/codeSize.ts';
import { bundlePage } from '../src/cli-app/render/web/bundle.ts';

const ROOT = join(import.meta.dirname, '..');
/** @quiver/ui's tokens, found by resolving them (root CLAUDE.md) */
const TOKENS = createRequire(import.meta.url).resolve('@quiver/ui/styles/tokens.css');

// the app's main process draws nothing
const design = readDesign({
  root: ROOT,
  folders: ['src/ui', 'src/viewer', 'src/desktop'],
  skip: (file) => file.startsWith('src/desktop/main/'),
});

test('the stylesheets and class strings were found', () => {
  assert.ok(design.declarations.length > 300, `only ${design.declarations.length} declarations read`);
  assert.ok(design.classes.length > 1000, `only ${design.classes.length} classes read`);
});

for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

// Styling is Tailwind's: only what utilities can't say has a stylesheet.
test("only Tailwind, the helpers and the code rows have a stylesheet of lens's own", () => {
  assert.deepEqual(design.stylesheets, [
    'src/ui/styles/app.css',
    'src/ui/styles/tailwind.css',
    'src/viewer/components/CodeRows/style.css',
  ]);
});

test("the viewer's default code size is the token's", () => {
  assert.match(readFileSync(TOKENS, 'utf8'), new RegExp(`--text-code: ${CODE_SIZE_DEFAULT}px;`));
});

// a selector that names a part nothing draws silently does nothing
test('every data-part a selector names is drawn', () => {
  assert.deepEqual(undrawnParts(design), []);
});

test('every class gives CSS: a typo or a step off the scales would otherwise do nothing, silently', async () => {
  let css = '';
  for (const page of [
    'viewer/main.tsx',
    'desktop/launcher/main.tsx',
    'desktop/shell/main.tsx',
    'desktop/menu/main.tsx',
  ]) {
    css += (await bundlePage(join(ROOT, 'src', page))).css;
  }
  assert.deepEqual(missingCss(design, css), []);
});
