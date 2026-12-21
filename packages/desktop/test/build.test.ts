// The desktop apps' release build checks the packed app says the version being released.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ReleaseError } from '@quiver/release';
import { bundlePlist, checkBuilt } from '../src/build.ts';

const APP = { bundle: 'Demo', asset: 'Demo-darwin-arm64.zip' };

test("the plist is the packed bundle's, where Forge puts it", () => {
  assert.equal(bundlePlist(APP, '/repo'), '/repo/release/Demo-darwin-arm64/Demo.app/Contents/Info.plist');
});

test.skipIf(process.platform !== 'darwin')('a build passes only when the packed app says the version', () => {
  const dir = mkdtempSync(join(tmpdir(), 'demo-build-'));
  assert.throws(() => checkBuilt(APP, dir, '1.0.0'), /the app says nothing, not 1\.0\.0/, 'nothing packed');
  const plist = bundlePlist(APP, dir);
  mkdirSync(dirname(plist), { recursive: true });
  writeFileSync(
    plist,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string>1.0.0</string></dict></plist>
`,
  );
  checkBuilt(APP, dir, '1.0.0');
  assert.throws(() => checkBuilt(APP, dir, '1.0.1'), ReleaseError);
});
