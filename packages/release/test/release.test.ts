// The parts of a release that can run without GitHub: the version bump, the notes, the packages it tests and
// releases.json. The whole flow is tried with each app's `bun run release <level> --dry-run`.

import { expect, test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { assetUrl, readEntry, withEntry } from '../src/manifest.ts';
import { bump, notesFrom, ReleaseError, shippedPackages } from '../src/release.ts';

test('a bump steps one part and zeroes the ones after it', () => {
  assert.equal(bump('0.17.1', 'patch'), '0.17.2');
  assert.equal(bump('0.17.1', 'minor'), '0.18.0');
  assert.equal(bump('0.17.1', 'major'), '1.0.0');
  assert.throws(() => bump('0.18.0-beta.1', 'patch'), ReleaseError);
});

test('the notes are the commit subjects, without release commits old or new', () => {
  const log = [
    '- fix(lens): a thing',
    '- chore(lens): release v0.18.0',
    '- chore: release v0.17.1',
    '- feat: older',
  ].join('\n');
  assert.equal(notesFrom(log), '- fix(lens): a thing\n- feat: older');
  assert.equal(notesFrom(''), '- No changes listed.');
  assert.equal(notesFrom('- chore(sprig): release v0.1.5\n'), '- No changes listed.');
});

test("an app ships the quiver packages its dependencies list: not its dev dependencies, nor what isn't quiver's", () => {
  const root = mkdtempSync(join(tmpdir(), 'release-shipped-'));
  try {
    const write = (path: string, json: object) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), JSON.stringify(json));
    };
    write('packages/ui/package.json', { name: '@quiver/ui' });
    write('packages/release/package.json', { name: '@quiver/release' });
    mkdirSync(join(root, 'packages', 'notes'));
    write('apps/demo/package.json', {
      dependencies: { '@quiver/ui': 'workspace:*', react: '^19.0.0' },
      devDependencies: { '@quiver/release': 'workspace:*' },
    });
    assert.deepEqual(shippedPackages(join(root, 'apps', 'demo'), root), [join(root, 'packages', 'ui')]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("releases.json: an app's entry is set alone, and read back only when it names its own release", () => {
  const lens = { version: '0.18.0', tag: 'lens-v0.18.0', asset: assetUrl('lens-v0.18.0', 'Lens.zip'), notes: '- a' };
  const sprig = { version: '0.2.0', tag: 'sprig-v0.2.0', asset: assetUrl('sprig-v0.2.0', 'Sprig.zip'), notes: '' };
  const text = withEntry(withEntry('{}\n', 'lens', lens), 'sprig', sprig);
  expect(JSON.parse(text)).toEqual({ lens, sprig });
  const newer = { ...lens, version: '0.18.1', tag: 'lens-v0.18.1', asset: assetUrl('lens-v0.18.1', 'Lens.zip') };
  expect(JSON.parse(withEntry(text, 'lens', newer))).toEqual({ lens: newer, sprig });
  expect(readEntry(JSON.parse(text), 'lens', 'Lens.zip')).toEqual(lens);
  expect(readEntry(JSON.parse(text), 'lens', 'Other.zip')).toBeNull();
  expect(readEntry({ lens: { ...lens, tag: 'sprig-v0.18.0' } }, 'lens', 'Lens.zip')).toBeNull();
  expect(readEntry({ lens: { ...lens, asset: 'https://example.com/Lens.zip' } }, 'lens', 'Lens.zip')).toBeNull();
  expect(lens.asset).toBe('https://github.com/miha53cevic/quiver/releases/download/lens-v0.18.0/Lens.zip');
});

test("quiver's releases.json parses, and every entry in it names its own release", async () => {
  const manifest = JSON.parse(await Bun.file(new URL('../../../releases.json', import.meta.url)).text());
  for (const [app, entry] of Object.entries(manifest as Record<string, { asset: string }>)) {
    expect(readEntry(manifest, app, entry.asset.split('/').at(-1)!)).not.toBeNull();
  }
});

// every app's install.sh, run against a releases.json with no entry of its own: it stops before
// downloading anything, saying so (the download itself is each app's own install test)
test.skipIf(process.platform !== 'darwin' || process.arch !== 'arm64')(
  "each install.sh reads only its own app's entry of releases.json",
  async () => {
    const { spawnSync } = await import('node:child_process');
    const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const dir = mkdtempSync(join(tmpdir(), 'install-manifest-'));
    try {
      const apps = {
        lens: 'Lens-darwin-arm64.zip',
        floorplan: 'floorplan-darwin-arm64',
        sprig: 'Sprig-darwin-arm64.zip',
      };
      for (const app of Object.keys(apps)) {
        // every other app's entry, and none of its own
        let text = '{}';
        for (const [other, otherFile] of Object.entries(apps)) {
          if (other === app) continue;
          const tag = `${other}-v1.0.0`;
          text = withEntry(text, other, { version: '1.0.0', tag, asset: assetUrl(tag, otherFile), notes: '' });
        }
        const manifest = join(dir, `${app}.json`);
        writeFileSync(manifest, text);
        const script = new URL(`../../../apps/${app}/install.sh`, import.meta.url).pathname;
        const env = { ...process.env, [`${app.toUpperCase()}_MANIFEST_URL`]: `file://${manifest}`, HOME: dir };
        const result = spawnSync('sh', [script], { env, encoding: 'utf8' });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(`quiver's releases.json lists no ${app} release yet`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
