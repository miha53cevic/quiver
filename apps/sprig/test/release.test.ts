// sprig's side of its update: the identity it gives @quiver/desktop's updater (the updater's own
// tests are the package's).

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { releaseUrl } from '@quiver/desktop/app';
import { parseRelease } from '@quiver/desktop/update';
import { APP, APP_ASSET, REPOSITORY } from '../src/shared/release.ts';

test("sprig's updater reads its entry of quiver's releases.json and takes its zip", () => {
  assert.deepEqual(APP, { name: 'sprig', bundle: 'Sprig', asset: 'Sprig-darwin-arm64.zip' });
  assert.equal(APP.asset, APP_ASSET);
  assert.equal(REPOSITORY, 'miha53cevic/sprig', 'the old repository, where the bridge release goes');
  const download = `https://github.com/miha53cevic/quiver/releases/download/sprig-v0.2.0/${APP_ASSET}`;
  const manifest = { sprig: { version: '0.2.0', tag: 'sprig-v0.2.0', asset: download, notes: '' } };
  assert.deepEqual(parseRelease(APP, manifest), { version: '0.2.0', assetUrl: download, notes: null });
  assert.equal(releaseUrl(APP, '0.2.0'), 'https://github.com/miha53cevic/quiver/releases/tag/sprig-v0.2.0');
});
