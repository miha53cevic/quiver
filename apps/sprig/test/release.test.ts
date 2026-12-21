// sprig's side of its update: the identity it gives @quiver/desktop's updater (the updater's own
// tests are the package's).

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { releaseUrl } from '@quiver/desktop/app';
import { parseRelease } from '@quiver/desktop/update';
import { APP, APP_ASSET, REPOSITORY } from '../src/shared/release.ts';

test("sprig's updater reads sprig's releases and takes its zip", () => {
  assert.deepEqual(APP, {
    name: 'sprig',
    bundle: 'Sprig',
    repository: 'miha53cevic/sprig',
    asset: 'Sprig-darwin-arm64.zip',
  });
  assert.equal(APP.repository, REPOSITORY);
  assert.equal(APP.asset, APP_ASSET);
  const download = `https://github.com/${REPOSITORY}/releases/download/v0.2.0/${APP_ASSET}`;
  const release = { tag_name: 'v0.2.0', assets: [{ name: APP_ASSET, browser_download_url: download }] };
  assert.deepEqual(parseRelease(APP, release), { version: '0.2.0', assetUrl: download, notes: null });
  assert.equal(releaseUrl(APP, '0.2.0'), 'https://github.com/miha53cevic/sprig/releases/tag/v0.2.0');
});
