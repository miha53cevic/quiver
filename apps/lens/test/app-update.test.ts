// lens's side of its update: the identity it gives @quiver/desktop's updater, and the release notes
// the App page shows from the CHANGELOG.md the app was built with (the updater's own tests are the
// package's).

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { releaseUrl } from '@quiver/desktop/app';
import { parseRelease } from '@quiver/desktop/update';
import { APP, APP_ASSET, changelogSection, REPOSITORY } from '../src/desktop/shared/release.ts';

test("lens's updater reads its entry of quiver's releases.json and takes its zip", () => {
  assert.deepEqual(APP, { name: 'lens', bundle: 'Lens', asset: 'Lens-darwin-arm64.zip' });
  assert.equal(APP.asset, APP_ASSET);
  assert.equal(REPOSITORY, 'miha53cevic/lens', 'the old repository, where the bridge release goes');
  const download = `https://github.com/miha53cevic/quiver/releases/download/lens-v0.18.0/${APP_ASSET}`;
  const manifest = { lens: { version: '0.18.0', tag: 'lens-v0.18.0', asset: download, notes: '' } };
  assert.deepEqual(parseRelease(APP, manifest), { version: '0.18.0', assetUrl: download, notes: null });
  assert.equal(releaseUrl(APP, '0.18.0'), 'https://github.com/miha53cevic/quiver/releases/tag/lens-v0.18.0');
});

// as release-please wrote CHANGELOG.md up to 0.17.1, and the release script writes it since
const CHANGELOG = [
  '# Changelog',
  '',
  '## [0.18.0](https://github.com/miha53cevic/lens/releases/tag/v0.18.0) (2026-12-22)',
  '',
  '- fix(lens): a thing',
  '',
  '## [0.11.0](https://github.com/miha53cevic/lens/compare/v0.10.0...v0.11.0) (2026-11-27)',
  '',
  '',
  '### Features',
  '',
  '* update the app from GitHub Releases ([0da62af](https://github.com/miha53cevic/lens/commit/0da62af97f104dc8))',
  '* keep <b>tags</b> as text',
  '',
  '## [0.10.0](https://github.com/miha53cevic/lens/compare/v0.9.1...v0.10.0) (2026-11-26)',
  '',
  '### Bug Fixes',
  '',
  '* an older fix ([6c9ea5b](https://github.com/miha53cevic/lens/commit/6c9ea5b))',
].join('\n');

test("a version's release notes from the changelog, in either shape", () => {
  assert.equal(changelogSection(CHANGELOG, '0.18.0'), '- fix(lens): a thing');
  assert.equal(
    changelogSection(CHANGELOG, '0.11.0'),
    '### Features\n\n* update the app from GitHub Releases\n* keep <b>tags</b> as text',
  );
  assert.equal(
    changelogSection(CHANGELOG, '0.10.0'),
    '### Bug Fixes\n\n* an older fix',
    'the last section runs to the end',
  );
  assert.equal(changelogSection(CHANGELOG, '0.9.0'), null);
});
