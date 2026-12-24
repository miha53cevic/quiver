// The design rules (src/check.ts) held over the package's own sources, and what only the package can check.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { designFailures, missingCss, nativeTitles, readDesign, undrawnParts } from '../src/check.ts';
import { MOTION } from '../src/motion.ts';

const ROOT = join(import.meta.dirname, '..');
const STYLES = join(ROOT, 'src', 'styles');
const read = (name: string) => readFileSync(join(STYLES, name), 'utf8');

// check.ts reads files; it draws nothing. src/shadcn is shadcn's, as its CLI writes it (scripts/shadcn.ts)
const design = readDesign({
  root: ROOT,
  folders: ['src'],
  skip: (file) => file === 'src/check.ts' || file.startsWith('src/shadcn/'),
});

test('the stylesheets and class strings were found', () => {
  assert.deepEqual(design.stylesheets, [
    'src/styles/base.css',
    'src/styles/shadcn.css',
    'src/styles/tailwind.css',
    'src/styles/tokens.css',
  ]);
  assert.ok(design.declarations.length > 150, `only ${design.declarations.length} declarations read`);
  assert.ok(design.classes.length > 500, `only ${design.classes.length} classes read`);
});

for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

test('every data-part a selector names is drawn', () => {
  assert.deepEqual(undrawnParts(design), []);
});

test('no element has a native title, but a frame', () => {
  assert.deepEqual(nativeTitles(design), [], "spread tipAttrs(text) (Tip.tsx) for the page's tooltip instead");
});

test('every class gives CSS: a typo or a step off the scales would otherwise do nothing, silently', async () => {
  const { default: tailwind } = await import('bun-plugin-tailwind');
  const result = await Bun.build({
    entrypoints: [join(import.meta.dirname, 'fixtures', 'page.ts')],
    target: 'browser',
    plugins: [tailwind],
    throw: true,
  });
  const css = (await result.outputs.find((file) => file.path.endsWith('.css'))?.text()) ?? '';
  assert.deepEqual(missingCss(design, css), []);
});

test('what script animates moves as the motion tokens do', () => {
  const tokens = read('tokens.css');
  assert.match(tokens, new RegExp(`--motion-enter: ${MOTION.enter}ms var\\(--ease-out\\);`));
  assert.match(tokens, new RegExp(`--motion-exit: ${MOTION.exit}ms var\\(--ease-in\\);`));
  assert.match(tokens, new RegExp(`--motion-move: ${MOTION.move}ms var\\(--ease-out\\);`));
  assert.ok(tokens.includes(`--ease-out: ${MOTION.easeOut};`));
  assert.ok(tokens.includes(`--ease-in: ${MOTION.easeIn};`));
});

// a utility that reads a token nothing sets gives CSS that does nothing, silently
test("every token Tailwind's theme reads is set in tokens.css", () => {
  const theme = read('tailwind.css').match(/@theme inline reference \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const used = new Set([...theme.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((match) => match[1]));
  const set = new Set([...read('tokens.css').matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((match) => match[1]));
  assert.ok(used.size > 40, `only ${used.size} tokens read`);
  // --tone is a part's own color, set where it's known (Tag's tones), as the theme's comment says
  assert.deepEqual([...used].filter((token) => !set.has(token) && token !== '--tone').sort(), []);
});
