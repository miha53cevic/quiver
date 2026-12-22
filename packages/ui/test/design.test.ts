// The package's own design rules, held by its suite.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const STYLES = join(import.meta.dirname, '..', 'src', 'styles');
const read = (name: string) => readFileSync(join(STYLES, name), 'utf8');

// a utility that reads a token nothing sets gives CSS that does nothing, silently
test("every token Tailwind's theme reads is set in tokens.css", () => {
  const theme = read('tailwind.css').match(/@theme inline reference \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const used = new Set([...theme.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((match) => match[1]));
  const set = new Set([...read('tokens.css').matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((match) => match[1]));
  assert.ok(used.size > 50, `only ${used.size} tokens read`);
  // --tone is a part's own color, set where it's known (Tag's tones), as the theme's comment says
  assert.deepEqual([...used].filter((token) => !set.has(token) && token !== '--tone').sort(), []);
});
