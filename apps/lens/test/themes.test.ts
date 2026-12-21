// The other apps wear lens's suggested themes from @quiver/theme's themes.json, generated from lens's
// own code: a lens theme change that wasn't regenerated (`bun run themes` at quiver's root) fails here.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { THEMES } from '@quiver/theme';
import { SUGGESTED_THEMES, themeSwatch } from '../src/cli-app/render/highlight.ts';

test("@quiver/theme's themes are lens's suggested ones, with lens's colors", async () => {
  const fromLens = await Promise.all(SUGGESTED_THEMES.map((name) => themeSwatch(name)));
  assert.deepEqual(THEMES, fromLens);
}, 30_000);
