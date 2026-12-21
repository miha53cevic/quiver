// themes.json is what derive.ts makes of the suggested themes: a change to the list, a theme file or the
// derivation that wasn't regenerated (`bun run themes` at quiver's root) fails here.
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/theme.ts';
import { suggestedSwatches } from '../scripts/swatches.ts';

test('themes.json holds the suggested themes, as derive.ts reads them', async () => {
  assert.deepEqual(THEMES, await suggestedSwatches());
}, 30_000);
