// lens's side of its update: the identity it gives @quiver/update's updater, and the release notes
// the App page shows from the CHANGELOG.md the app was built with (the updater's own tests are the
// package's).

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readRelease, releaseUrl } from '@quiver/update';
import { APP, APP_ASSET, changelogSection } from '../src/desktop/shared/release.ts';

test("lens's updater reads its entry of quiver's releases.json and takes its zip", () => {
  assert.deepEqual(APP, { name: 'lens', bundle: 'Lens', asset: 'Lens-darwin-arm64.zip' });
  assert.equal(APP.asset, APP_ASSET);
  const download = `https://github.com/miha53cevic/quiver/releases/download/lens-v0.18.0/${APP_ASSET}`;
  const manifest = { lens: { version: '0.18.0', tag: 'lens-v0.18.0', asset: download, notes: '' } };
  assert.deepEqual(readRelease(manifest, APP.name, APP.asset), { version: '0.18.0', assetUrl: download, notes: null });
  assert.equal(releaseUrl(APP.name, '0.18.0'), 'https://github.com/miha53cevic/quiver/releases/tag/lens-v0.18.0');
});

// as the release script writes CHANGELOG.md, atop release-please's sections up to 0.17.1, whose
// headings still end the section before them
const CHANGELOG = [
  '# Changelog',
  '',
  '## [0.18.0](https://github.com/miha53cevic/quiver/releases/tag/lens-v0.18.0) (2026-12-22)',
  '',
  '- fix(lens): a thing',
  '- feat(lens): another',
  '',
  '## [0.17.2](https://github.com/miha53cevic/quiver/releases/tag/lens-v0.17.2) (2026-12-21)',
  '',
  '- fix(lens): an older thing',
  '',
  '## [0.17.1](https://github.com/miha53cevic/lens/compare/v0.17.0...v0.17.1) (2026-12-01)',
  '',
  '### Bug Fixes',
].join('\n');

test("a version's release notes from the changelog", () => {
  assert.equal(changelogSection(CHANGELOG, '0.18.0'), '- fix(lens): a thing\n- feat(lens): another');
  assert.equal(
    changelogSection(CHANGELOG, '0.17.2'),
    '- fix(lens): an older thing',
    "ends at release-please's heading",
  );
  assert.equal(changelogSection(CHANGELOG, '0.9.0'), null);
});
