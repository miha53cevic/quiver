import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readlinkSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bump } from '../scripts/release.ts';
import { readRelease } from '@quiver/update';
import { ASSET, isNewer, latestRelease, replaceBinary } from '../src/cli/update.ts';
import { tempRoot } from './helpers.ts';

/** floorplan's entry of a releases.json, as `floorplan update` reads it */
const parseRelease = (manifest: unknown) => readRelease(manifest, 'floorplan', ASSET);

const PREFIX = 'https://github.com/miha53cevic/quiver/releases/download/';
/** quiver's releases.json with floorplan at `version` (`v0.2.0`), its binary at `url`, and another app beside it */
const release = (version: string, url = `${PREFIX}floorplan-${version}/${ASSET}`, file = ASSET) => ({
  lens: { version: '9.0.0', tag: 'lens-v9.0.0', asset: `${PREFIX}lens-v9.0.0/Lens-darwin-arm64.zip`, notes: '' },
  floorplan: {
    version: version.replace(/^v/, ''),
    tag: `floorplan-${version}`,
    asset: file === ASSET ? url : url.replace(ASSET, file),
    notes: '- feat: something\n',
  },
});

/** A stand-in for the binary: a script that says `version` when asked, and records being run otherwise. */
const fakeBinary = (version: string): string =>
  `#!/bin/sh\nif [ "$1" = --version ]; then echo ${version}; exit 0; fi\necho "$@" >> "$(dirname "$0")/ran"\n`;

describe('isNewer', () => {
  test('compares x.y.z part by part', () => {
    expect(isNewer('0.2.0', '0.1.9')).toBe(true);
    expect(isNewer('v1.0.0', '0.9.9')).toBe(true);
    expect(isNewer('0.1.10', '0.1.9')).toBe(true);
    expect(isNewer('0.1.0', '0.1.0')).toBe(false);
    expect(isNewer('0.1.0', '0.2.0')).toBe(false);
  });
  test('anything but x.y.z is never newer', () => {
    expect(isNewer('0.2.0-beta', '0.1.0')).toBe(false);
    expect(isNewer('latest', '0.1.0')).toBe(false);
  });
});

describe("floorplan's entry", () => {
  test('reads the version, the binary and the notes', () => {
    expect(parseRelease(release('v0.2.0'))).toEqual({
      version: '0.2.0',
      assetUrl: `${PREFIX}floorplan-v0.2.0/${ASSET}`,
      notes: '- feat: something',
    });
  });
  test("refuses a binary from anywhere but quiver's releases", () => {
    expect(parseRelease(release('v0.2.0', 'https://example.com/floorplan'))).toBeNull();
    expect(
      parseRelease(release('v0.2.0', `https://github.com/miha53cevic/floorplan/releases/download/v0.2.0/${ASSET}`)),
    ).toBeNull();
  });
  test("refuses an entry without the binary, with an odd version, or another app's", () => {
    expect(parseRelease({ lens: release('v0.2.0').lens })).toBeNull();
    expect(parseRelease(release('v0.2.0', undefined, 'other.zip'))).toBeNull();
    expect(parseRelease(release('nightly'))).toBeNull();
    expect(parseRelease(null)).toBeNull();
  });
});

describe('downloading a release', () => {
  let stop: (() => void) | null = null;
  afterEach(() => {
    stop?.();
    stop = null;
  });

  /** A fake GitHub: releases.json, and floorplan's binary saying `says` when asked its version. */
  function github(version: string, says: string): { latest: string; prefix: string } {
    const server: Bun.Server<undefined> = Bun.serve({
      port: 0,
      fetch(request): Response {
        const url = new URL(request.url);
        if (url.pathname === '/latest')
          return Response.json(release(`v${version}`, `${server.url}dl/floorplan-v${version}/${ASSET}`));
        if (url.pathname === `/dl/floorplan-v${version}/${ASSET}`) return new Response(fakeBinary(says));
        return new Response('no', { status: 404 });
      },
    });
    stop = () => server.stop(true);
    return { latest: `${server.url}latest`, prefix: `${server.url}dl/` };
  }

  test('replaces the binary with the newer one', async () => {
    const { latest, prefix } = github('0.2.0', '0.2.0');
    const dir = tempRoot();
    const target = join(dir, 'floorplan');
    writeFileSync(target, fakeBinary('0.1.0'), { mode: 0o755 });
    const found = await latestRelease({ url: latest, prefix });
    expect(found.version).toBe('0.2.0');
    await replaceBinary(target, found);
    expect(spawnSync(target, ['--version'], { encoding: 'utf8' }).stdout.trim()).toBe('0.2.0');
  });

  test("keeps the old binary when the download isn't the version it should be", async () => {
    const { latest, prefix } = github('0.2.0', '0.1.5');
    const dir = tempRoot();
    const target = join(dir, 'floorplan');
    writeFileSync(target, fakeBinary('0.1.0'), { mode: 0o755 });
    await expect(replaceBinary(target, await latestRelease({ url: latest, prefix }))).rejects.toThrow(
      "isn't floorplan 0.2.0",
    );
    expect(spawnSync(target, ['--version'], { encoding: 'utf8' }).stdout.trim()).toBe('0.1.0');
  });

  test('a release whose binary is elsewhere is refused', async () => {
    const { latest } = github('0.2.0', '0.2.0');
    await expect(latestRelease({ url: latest })).rejects.toThrow('has no');
  });
});

test('bump steps the version', () => {
  expect(bump('0.1.9', 'patch')).toBe('0.1.10');
  expect(bump('0.1.9', 'minor')).toBe('0.2.0');
  expect(bump('0.1.9', 'major')).toBe('1.0.0');
});

describe('install.sh', () => {
  const macArm = process.platform === 'darwin' && process.arch === 'arm64';
  const script = join(import.meta.dir, '..', 'install.sh');

  function install(dir: string, binary: string, pathDir: string) {
    return spawnSync('sh', [script], {
      encoding: 'utf8',
      env: {
        ...process.env,
        HOME: join(dir, 'home'),
        FLOORPLAN_HOME: join(dir, 'home', '.floorplan'),
        FLOORPLAN_BIN_DIR: pathDir,
        PATH: `${pathDir}:/usr/bin:/bin`,
        FLOORPLAN_INSTALL_URL: `file://${binary}`,
      },
    });
  }

  test.skipIf(!macArm)('installs, links onto the PATH and runs setup; again, it updates', () => {
    const dir = tempRoot();
    const binary = join(dir, 'download');
    writeFileSync(binary, fakeBinary('0.3.0'));
    const pathDir = join(dir, 'pathbin');
    mkdirSync(pathDir);
    const first = install(dir, binary, pathDir);
    expect(first.status).toBe(0);
    const bin = join(dir, 'home', '.floorplan', 'bin', 'floorplan');
    expect(readlinkSync(join(pathDir, 'floorplan'))).toBe(bin);
    expect(first.stdout).toContain('floorplan 0.3.0 is in');
    expect(readFileSync(join(dir, 'home', '.floorplan', 'bin', 'ran'), 'utf8')).toBe('setup\n');
    // an update: setup again, then the planners stopped
    expect(install(dir, binary, pathDir).status).toBe(0);
    expect(readFileSync(join(dir, 'home', '.floorplan', 'bin', 'ran'), 'utf8')).toBe('setup\nsetup\nstop --all\n');
  });

  test.skipIf(!macArm)('leaves another floorplan on the PATH alone', () => {
    const dir = tempRoot();
    const binary = join(dir, 'download');
    writeFileSync(binary, fakeBinary('0.3.0'));
    const pathDir = join(dir, 'pathbin');
    mkdirSync(pathDir);
    symlinkSync('/somewhere/checkout/src/cli/cli.ts', join(pathDir, 'floorplan'));
    const result = install(dir, binary, pathDir);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("isn't this install's");
    expect(readlinkSync(join(pathDir, 'floorplan'))).toBe('/somewhere/checkout/src/cli/cli.ts');
  });

  test.skipIf(!macArm)("stops when the download doesn't run", () => {
    const dir = tempRoot();
    const binary = join(dir, 'download');
    writeFileSync(binary, 'not a program');
    const pathDir = join(dir, 'pathbin');
    mkdirSync(pathDir);
    const result = install(dir, binary, pathDir);
    expect(result.status).not.toBe(0);
    expect(existsSync(join(dir, 'home', '.floorplan', 'bin', 'floorplan'))).toBe(false);
  });
});
