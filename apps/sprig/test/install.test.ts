// install.sh, the README's one-line install: it parses, it fetches the asset the release script
// attaches, and it puts that app in place of the old one.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { installCommand } from '@quiver/update';
import { APP, APP_ASSET } from '../src/shared/release.ts';
import { fakeAppZip } from './fixtures/fakeApp.ts';

const root = join(import.meta.dirname, '..');
const script = join(root, 'install.sh');
const source = readFileSync(script, 'utf8');

test.skipIf(process.platform === 'win32')('install.sh is plain sh that parses', () => {
  execFileSync('sh', ['-n', script]);
  assert.match(source, /^#!\/bin\/sh\n/);
  assert.ok(!/\[\[|\bfunction\b|\blocal\b/.test(source), 'no bashisms: macOS runs it with sh');
  assert.ok(!/\bsudo\b/.test(source.replace(/^#.*$/gm, '')), 'never sudo');
});

test("install.sh fetches the asset the release script attaches, as quiver's releases.json names it", () => {
  const release = readFileSync(join(root, 'scripts', 'release.ts'), 'utf8');
  assert.match(release, /asset: join\(RELEASE, APP\.asset\)/, 'the release attaches APP.asset (APP_ASSET)');
  assert.ok(source.includes(`/releases/download/sprig-v[0-9]*\\.[0-9]*\\.[0-9]*/${APP_ASSET}`));
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.ok(readme.includes(installCommand(APP.name)), "the README's line is quiver's install command for sprig");
});

test.skipIf(process.platform !== 'darwin' || process.arch !== 'arm64')(
  'install.sh puts the downloaded app in place of the old one',
  () => {
    const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'sprig-install-')));
    const apps = join(dir, 'Applications');
    const run = (zip: string) =>
      spawnSync('sh', [script], {
        env: { ...process.env, SPRIG_INSTALL_URL: pathToFileURL(zip).href, SPRIG_INSTALL_DIR: apps },
        encoding: 'utf8',
      });
    const version = () =>
      execFileSync('defaults', ['read', join(apps, 'Sprig.app', 'Contents', 'Info'), 'CFBundleShortVersionString'], {
        encoding: 'utf8',
      }).trim();

    const first = run(fakeAppZip(dir, '0.10.0'));
    assert.equal(first.status, 0, first.stderr);
    assert.equal(version(), '0.10.0');
    assert.match(first.stdout, /sprig 0\.10\.0 is in .*Sprig\.app\./);
    assert.match(first.stdout, /⌘O opens a repository/, 'it says what to do next, and nothing sprig lacks');

    const second = run(fakeAppZip(dir, '0.11.0'));
    assert.equal(second.status, 0, second.stderr);
    assert.equal(version(), '0.11.0', 'a second run updates');

    const missing = run(join(dir, 'nothing.zip'));
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /^sprig: couldn't download/m);
    assert.equal(version(), '0.11.0', 'a failed download leaves the app as it was');
    assert.ok(!existsSync(join(apps, 'old.app')));
  },
);
