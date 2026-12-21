// Every app's update: reading quiver's releases.json and comparing it (update.ts), and a desktop app's
// taking it: download, unpack, check, and the script that swaps the bundle once the app quits
// (bundle.ts). GitHub is a stubbed fetch; the app is a made-up one, and its release a fake bundle
// (fixtures/fakeApp.ts). Each app's own tests check the identity it passes in.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CHECK_EVERY_MS,
  cleanNotes,
  installCommand,
  isDue,
  isNewer,
  latestRelease,
  notesVersion,
  readRelease,
  releaseUrl,
  sourceUrl,
  type AppBundle,
  type Release,
  type UpdateState,
} from '../src/update.ts';
import {
  appBundle,
  bundleVersion,
  checkDaily,
  electronParts,
  swapScript,
  Updater,
  type UpdaterDeps,
} from '../src/bundle.ts';
import { DOWNLOAD_PREFIX, MANIFEST_URL } from '@quiver/release/manifest';
import { fakeAppZip } from './fixtures/fakeApp.ts';

const APP: AppBundle = { name: 'demo', bundle: 'Demo', asset: 'Demo-darwin-arm64.zip' };
const { asset: APP_ASSET } = APP;
const DOWNLOAD = `${DOWNLOAD_PREFIX}demo-v0.11.0/${APP_ASSET}`;
const ENTRY = { version: '0.11.0', tag: 'demo-v0.11.0', asset: DOWNLOAD, notes: '' };
/** quiver's releases.json, with another app's entry beside the demo's */
const manifest = (entry: object = ENTRY) => ({ other: { ...ENTRY, tag: 'other-v9.0.0' }, demo: entry });
const RELEASE = manifest();
const onMac = process.platform === 'darwin';
const parse = (manifest: unknown): Release | null => readRelease(manifest, APP.name, APP.asset);

test('versions compare as numbers, and only x.y.z counts', () => {
  assert.ok(isNewer('0.11.0', '0.10.0'));
  assert.ok(isNewer('v1.0.0', '0.99.9'));
  assert.ok(isNewer('0.10.1', '0.10.0'));
  assert.ok(!isNewer('0.10.0', '0.10.0'));
  assert.ok(!isNewer('0.9.0', '0.10.0'), 'not as text');
  assert.ok(!isNewer('0.11.0-beta.1', '0.10.0'), 'a pre-release is never offered');
  assert.ok(!isNewer('0.11.0', ''));
});

test("releases.json's entry for the app: its version and zip, from quiver's own releases only", () => {
  assert.deepEqual(parse(RELEASE), { version: '0.11.0', assetUrl: DOWNLOAD, notes: null });
  assert.equal(parse({ other: ENTRY }), null, 'no entry for this app yet');
  assert.equal(parse(manifest({ ...ENTRY, version: 'nightly' })), null);
  assert.equal(parse(manifest({ ...ENTRY, tag: 'other-v0.11.0' })), null, "another app's tag");
  assert.equal(parse(manifest({ ...ENTRY, asset: 'https://example.com/Demo.zip' })), null);
  assert.equal(parse(manifest({ ...ENTRY, asset: DOWNLOAD.replace(APP_ASSET, 'Other.zip') })), null);
  assert.equal(parse('not json'), null);
});

// what release-please wrote, as a release's body
const NOTES_0_11 = [
  '## [0.11.0](https://github.com/owner/demo/compare/v0.10.0...v0.11.0) (2026-11-27)',
  '',
  '',
  '### Features',
  '',
  '* update the app from GitHub Releases ([0da62af](https://github.com/owner/demo/commit/0da62af97f104dc8))',
  '* keep <b>tags</b> as text',
  '',
].join('\n');
const CLEAN_0_11 = '### Features\n\n* update the app from GitHub Releases\n* keep <b>tags</b> as text';

test("release notes: without the version's heading and the commit links", () => {
  assert.equal(cleanNotes(NOTES_0_11), CLEAN_0_11);
  assert.equal(
    cleanNotes('- fix(demo): a thing\n- feat(demo): another'),
    '- fix(demo): a thing\n- feat(demo): another',
  );
  assert.equal(parse(manifest({ ...ENTRY, notes: NOTES_0_11 }))?.notes, CLEAN_0_11);
  assert.equal(parse(manifest({ ...ENTRY, notes: '## [0.11.0](x) (2026-11-27)\n' }))?.notes, null, 'nothing left');
  assert.equal(parse(manifest({ ...ENTRY, notes: 42 }))?.notes, null);
  assert.ok(cleanNotes('x'.repeat(50_000)).length <= 20_000, 'a body past any release is cut');
});

test("a release's page is built only from x.y.z", () => {
  assert.equal(releaseUrl(APP.name, '0.11.0'), 'https://github.com/miha53cevic/quiver/releases/tag/demo-v0.11.0');
  assert.equal(releaseUrl(APP.name, '0.11.0/../../evil'), null);
  assert.equal(releaseUrl(APP.name, ''), null);
});

test("an app's addresses in quiver: its source, its install line", () => {
  assert.equal(sourceUrl('demo'), 'https://github.com/miha53cevic/quiver/tree/main/apps/demo');
  assert.equal(
    installCommand('demo'),
    'curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/demo/install.sh | sh',
  );
});

test('the notes shown are the offered or incoming release, else this one', () => {
  const available: UpdateState = { kind: 'available', version: '0.11.0', canApply: true, folder: '/', notes: null };
  assert.equal(notesVersion(available, '0.10.0'), '0.11.0');
  assert.equal(notesVersion({ kind: 'applying', version: '0.11.0', progress: 0.5 }, '0.10.0'), '0.11.0');
  assert.equal(notesVersion({ kind: 'current' }, '0.10.0'), '0.10.0');
  assert.equal(notesVersion({ kind: 'failed', label: 'x', detail: 'y' }, '0.10.0'), '0.10.0');
});

test('a daily check is due when never asked, a day on, or when the clock went back', () => {
  const now = 1_700_000_000_000;
  assert.ok(isDue(null, now));
  assert.ok(!isDue(now - CHECK_EVERY_MS + 1, now));
  assert.ok(isDue(now - CHECK_EVERY_MS, now));
  assert.ok(isDue(now + 1, now));
});

test("the latest release: the app's entry, asked with its User-Agent; each failure says why", async () => {
  const heard: (string | null)[] = [];
  const answering = (answer: () => Response | Promise<Response>) => async (_url: string, init?: RequestInit) => {
    heard.push(new Headers(init?.headers).get('user-agent'));
    return answer();
  };
  const ask = (answer: () => Response | Promise<Response>) =>
    latestRelease({ name: 'demo', asset: APP_ASSET, userAgent: 'demo-app', fetch: answering(answer) });
  assert.deepEqual(await ask(() => Response.json(RELEASE)), { version: '0.11.0', assetUrl: DOWNLOAD, notes: null });
  assert.deepEqual(heard, ['demo-app']);
  await assert.rejects(
    ask(() => Promise.reject(new TypeError('offline'))),
    /couldn't reach GitHub/,
  );
  await assert.rejects(
    ask(() => new Response('', { status: 404 })),
    /GitHub answered 404 for quiver's releases\.json/,
  );
  await assert.rejects(
    ask(() => new Response('not json')),
    /has no demo release with Demo-darwin-arm64\.zip/,
  );
});

test("Electron's parts: its version, packing and temp folder, the process, and its quit", () => {
  const did: string[] = [];
  const parts = electronParts({
    getVersion: () => '1.2.3',
    isPackaged: true,
    getPath: (name) => '/tmp/' + name,
    quit: () => void did.push('quit'),
  });
  assert.equal(parts.current, '1.2.3');
  assert.equal(parts.packed, true);
  assert.equal(parts.tempDir, '/tmp/temp');
  assert.equal(parts.pid, process.pid);
  assert.equal(parts.execPath, process.execPath);
  parts.quit();
  assert.deepEqual(did, ['quit']);
});

test('the daily ticker checks now and on every tick, until stopped', async () => {
  let checks = 0;
  const stop = checkDaily({ checkIfDue: async () => void checks++ }, 5);
  assert.equal(checks, 1, 'at once');
  await new Promise((resolve) => setTimeout(resolve, 30));
  stop();
  const after = checks;
  assert.ok(after >= 2, 'and on its ticks');
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(checks, after, 'stopped');
});

test('the bundle an executable runs from', () => {
  assert.equal(appBundle('/Applications/Demo.app/Contents/MacOS/Demo'), '/Applications/Demo.app');
  assert.equal(appBundle('/Users/ana/Applications/Demo.app/Contents/MacOS/Demo'), '/Users/ana/Applications/Demo.app');
  assert.equal(appBundle('/usr/local/bin/electron'), null);
});

/** An "installed" Demo.app of this version, the stubbed GitHub, and what the updater did. */
function setup(version = '0.10.0', answers: Record<string, () => Response> = {}) {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'demo-update-')));
  const apps = join(dir, 'Applications');
  mkdirSync(join(apps, 'Demo.app', 'Contents', 'MacOS'), { recursive: true });
  const zip = onMac ? readFileSync(fakeAppZip(dir, '0.11.0', 'Demo')) : new Uint8Array();
  const routes: Record<string, () => Response> = {
    [MANIFEST_URL]: () => Response.json(RELEASE),
    [DOWNLOAD]: () => new Response(zip, { headers: { 'content-length': String(zip.length) } }),
    ...answers,
  };
  const did: string[] = [];
  /** The store's side of the daily check, and the clock */
  const daily = { on: true, checkedAt: null as number | null, now: 1_700_000_000_000 };
  const states: UpdateState['kind'][] = [];
  const told: UpdateState[] = [];
  const deps: UpdaterDeps = {
    app: APP,
    current: version,
    packed: true,
    platform: 'darwin',
    arch: 'arm64',
    execPath: join(apps, 'Demo.app', 'Contents', 'MacOS', 'Demo'),
    pid: process.pid,
    tempDir: dir,
    fetch: async (url) => {
      did.push('fetch ' + url);
      return routes[url]?.() ?? new Response('', { status: 404 });
    },
    startScript: (path) => void did.push('script ' + path),
    quit: () => void did.push('quit'),
    changed: () => {
      states.push(updater.state.kind);
      told.push(updater.state);
    },
    relaunch: false,
    daily: () => daily.on,
    checkedAt: () => daily.checkedAt,
    setCheckedAt: (at) => void (daily.checkedAt = at),
    now: () => daily.now,
  };
  const updater = new Updater(deps);
  return { dir, apps, updater, did, states, told, deps, daily };
}

test('a checkout or another platform has nothing to check', async () => {
  const source = new Updater({ ...setup().deps, packed: false });
  assert.equal(source.state.kind, 'source');
  await source.check();
  assert.equal(source.state.kind, 'source');
  assert.equal(new Updater({ ...setup().deps, arch: 'x64' }).state.kind, 'unsupported');
  assert.equal(new Updater({ ...setup().deps, execPath: '/usr/bin/electron' }).state.kind, 'unsupported');
});

test('a check says up to date, or offers the newer release', async () => {
  const latest = setup('0.11.0');
  assert.equal(latest.updater.state.kind, 'idle', 'nothing checked on its own');
  assert.deepEqual(latest.did, []);
  await latest.updater.check();
  assert.deepEqual(latest.states, ['checking', 'current']);

  const older = setup('0.10.0');
  await older.updater.check();
  assert.deepEqual(older.updater.state, {
    kind: 'available',
    version: '0.11.0',
    canApply: true,
    folder: older.apps,
    notes: null,
  });
});

const DAY = 24 * 60 * 60_000;
const LATEST = MANIFEST_URL;
const asks = (did: string[]) => did.filter((line) => line === 'fetch ' + LATEST).length;

test('the daily check asks at most once a day, and never with Auto-check off', async () => {
  const { updater, did, daily } = setup('0.11.0');
  await updater.checkIfDue();
  assert.equal(asks(did), 1, 'never asked: asks');
  assert.equal(daily.checkedAt, daily.now);
  assert.equal(updater.state.kind, 'current');

  daily.now += DAY - 1;
  await updater.checkIfDue();
  assert.equal(asks(did), 1, 'within a day: not again');
  daily.now += 1;
  await updater.checkIfDue();
  assert.equal(asks(did), 2, 'a day on: again');

  daily.now -= 2 * DAY;
  await updater.checkIfDue();
  assert.equal(asks(did), 3, 'the clock went back past the last ask: asks');

  daily.on = false;
  daily.now += 5 * DAY;
  await updater.checkIfDue();
  assert.equal(asks(did), 3, 'Auto-check off: never');

  const source = setup('0.11.0');
  await new Updater({ ...source.deps, packed: false }).checkIfDue();
  assert.equal(asks(source.did), 0, 'a checkout asks nothing');
});

test("any check counts as the day's, saved before GitHub answers", async () => {
  let answer: (response: Response) => void = () => {};
  const answered = new Promise<Response>((resolve) => (answer = resolve));
  const { deps, did, daily } = setup('0.10.0');
  const updater = new Updater({
    ...deps,
    fetch: async (url) => {
      did.push('fetch ' + url);
      return answered;
    },
  });
  const checking = updater.check();
  assert.equal(daily.checkedAt, daily.now, 'the time is saved before the answer');
  answer(Response.json(RELEASE));
  await checking;
  assert.equal(updater.state.kind, 'available');
  await updater.checkIfDue();
  assert.equal(asks(did), 1, "the reader's own check was the day's");
});

test('a daily check that fails shows nothing; one the reader asked for says why', async () => {
  const down = { [LATEST]: () => new Response('', { status: 503 }) };
  const quiet = setup('0.10.0', down);
  await quiet.updater.checkIfDue();
  assert.equal(quiet.updater.state.kind, 'idle', 'back as it was');
  assert.deepEqual(quiet.states, ['checking', 'idle']);
  assert.equal(quiet.daily.checkedAt, quiet.daily.now, 'and it waits a day');

  const asked = setup('0.10.0', down);
  await asked.updater.check();
  assert.equal(asked.updater.state.kind, 'failed');
});

test('a check that fails says why: no entry for the app yet, or GitHub not answering', async () => {
  const failed = async (answer: () => Response) => {
    const { updater } = setup('0.10.0', { [MANIFEST_URL]: answer });
    await updater.check();
    return updater.state;
  };
  assert.deepEqual(await failed(() => Response.json({ other: ENTRY })), {
    kind: 'failed',
    label: "Couldn't check for updates",
    detail: "quiver's releases.json has no demo release with Demo-darwin-arm64.zip",
  });
  assert.deepEqual(await failed(() => new Response('', { status: 503 })), {
    kind: 'failed',
    label: "Couldn't check for updates",
    detail: "GitHub answered 503 for quiver's releases.json",
  });
});

test.skipIf(!onMac)('taking it: download, unpack, check the version, then the script and quit', async () => {
  const { updater, did, dir, told } = setup();
  await updater.check();
  await updater.apply();
  assert.equal(updater.state.kind, 'applying', 'the app is quitting');
  const progress = told.flatMap((state) => (state.kind === 'applying' ? [state.progress] : []));
  assert.equal(progress[0], null, 'nothing in yet');
  assert.equal(progress.at(-1), 1, 'the whole download, told before the app quits');
  assert.equal(did.at(-1), 'quit');
  const script = did.at(-2)!.replace(/^script /, '');
  assert.ok(script.endsWith('swap.sh'));
  const staged = join(script, '..', 'new', 'Demo.app');
  assert.equal(bundleVersion(staged), '0.11.0');
  assert.ok(readFileSync(script, 'utf8').includes(`while kill -0 ${process.pid}`), 'it waits for this app to quit');
  assert.ok(readdirSync(dir).some((name) => name.startsWith('demo-update-')));
});

test.skipIf(!onMac)("a download that isn't the release it says is never put in place", async () => {
  const wrong = readFileSync(fakeAppZip(realpathSync.native(mkdtempSync(join(tmpdir(), 'demo-'))), '0.9.0', 'Demo'));
  const { updater, did } = setup('0.10.0', { [DOWNLOAD]: () => new Response(wrong) });
  await updater.check();
  await updater.apply();
  assert.deepEqual(updater.state, {
    kind: 'failed',
    label: "Couldn't update to 0.11.0",
    detail: 'The download is demo 0.9.0, not 0.11.0.',
  });
  assert.ok(!did.includes('quit'));
});

test.skipIf(process.platform === 'win32')('the swap script replaces the bundle once the app is gone', () => {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'demo-swap-')));
  const work = join(dir, 'work');
  const app = join(dir, 'Demo.app');
  const staged = join(work, 'new', 'Demo.app');
  mkdirSync(join(app, 'old-marker'), { recursive: true });
  mkdirSync(join(staged, 'new-marker'), { recursive: true });
  // a process that has already exited: the script doesn't wait
  const gone = spawnSync('true').pid;
  const script = swapScript({ name: 'demo', pid: gone, app, staged, workDir: work, relaunch: false });
  assert.ok(!script.includes('open '), 'tests never start an app');
  const run = spawnSync('sh', ['-c', script], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(existsSync(join(app, 'new-marker')));
  assert.ok(!existsSync(join(app, 'old-marker')));
  assert.ok(!existsSync(work), 'the update leaves nothing behind');
  assert.ok(swapScript({ name: 'demo', pid: 1, app, staged, workDir: work, relaunch: true }).includes(`open '${app}'`));
});
