// A desktop app's own update, from its entry in quiver's releases.json. Electron's autoUpdater
// (Squirrel.Mac) needs a signed app and nothing signs quiver's apps, so this takes install.sh's steps
// instead: download the zip, unpack it with ditto, and once the app has quit, a small script swaps the
// bundle and starts it again. Nothing on that path asks for the quarantine flag, so the new app opens
// without Gatekeeper's prompt. It checks once a day by itself (`checkIfDue`, unless the app's auto-check
// setting is off) and when the reader asks; it downloads only on the reader's click, and only the main
// process picks what is downloaded. No Electron here: each app's index.ts gives it the app's identity,
// its Electron parts (`electronParts`, which takes Electron's app as an argument) and its store.

import { execFile, spawn } from 'node:child_process';
import { accessSync, constants, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import {
  CHECK_TICK_MS,
  isDue,
  isNewer,
  latestRelease,
  type AppBundle,
  type Release,
  type UpdateState,
} from './update.ts';

/** How often a download's progress reaches the pages, at most */
const PROGRESS_MS = 250;

/** The .app bundle an executable runs from (`…/Lens.app/Contents/MacOS/Lens` → `…/Lens.app`); null outside one */
export function appBundle(execPath: string): string | null {
  return /^(\/.+?\.app)\/Contents\/MacOS\/[^/]+$/.exec(execPath)?.[1] ?? null;
}

/** Whether the app's bundle, and the folder it sits in, can be written to: what swapping it needs. */
export function canReplace(bundle: string): boolean {
  try {
    accessSync(dirname(bundle), constants.W_OK);
    accessSync(bundle, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/** The CFBundleShortVersionString of an unpacked app (an XML Info.plist, as Electron's packager writes it); null when none */
export function bundleVersion(bundle: string): string | null {
  try {
    const plist = readFileSync(join(bundle, 'Contents', 'Info.plist'), 'utf8');
    return /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/.exec(plist)?.[1] ?? null;
  } catch {
    return null;
  }
}

const quote = (text: string) => "'" + text.replace(/'/g, "'\\''") + "'";

export interface Swap {
  /** Whose updater wrote it, for anyone who finds it */
  name: string;
  /** The app's process: the script waits until it is gone */
  pid: number;
  /** The bundle to replace */
  app: string;
  /** The new bundle, unpacked */
  staged: string;
  /** The update's own folder: the old bundle waits there, and all of it goes at the end */
  workDir: string;
  /** Start the app again once swapped (tests don't) */
  relaunch: boolean;
}

/** The script that swaps the bundle once the app has quit. The old one comes back if the new one can't go in. */
export function swapScript({ name, pid, app, staged, workDir, relaunch }: Swap): string {
  const old = join(workDir, 'old.app');
  return [
    '#!/bin/sh',
    `# written by ${name}'s updater (@quiver/update)`,
    `while kill -0 ${pid} 2>/dev/null; do sleep 0.2; done`,
    `if mv ${quote(app)} ${quote(old)}; then`,
    `  if mv ${quote(staged)} ${quote(app)}; then rm -rf ${quote(old)}; else mv ${quote(old)} ${quote(app)}; fi`,
    'fi',
    ...(relaunch ? [`open ${quote(app)}`] : []),
    `rm -rf ${quote(workDir)}`,
    '',
  ].join('\n');
}

export interface UpdaterDeps {
  /** Which app this is: its name, its zip and its bundle */
  app: AppBundle;
  /** This app's version */
  current: string;
  /** A packed app (from a checkout, git pull updates it) */
  packed: boolean;
  platform: NodeJS.Platform;
  arch: string;
  execPath: string;
  pid: number;
  /** Where an update is downloaded and unpacked */
  tempDir: string;
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  /** Starts the swap script at this path, detached: it outlives the app */
  startScript(path: string): void;
  quit(): void;
  /** The state changed: the pages are told */
  changed(): void;
  /** Start the app again after the swap (tests don't) */
  relaunch?: boolean;
  /** The app's auto-check setting is on (its store) */
  daily(): boolean;
  /** When it last read releases.json (ms); null: never */
  checkedAt(): number | null;
  setCheckedAt(at: number): void;
  /** ms since the epoch (tests set it) */
  now?(): number;
}

export class Updater {
  state: UpdateState;
  private release: Release | null = null;
  private readonly bundle: string | null;
  private readonly deps: UpdaterDeps;

  constructor(deps: UpdaterDeps) {
    this.deps = deps;
    this.bundle = appBundle(deps.execPath);
    // the release has only the Apple silicon app: anything else has nothing to take
    const supported = deps.platform === 'darwin' && deps.arch === 'arm64' && this.bundle !== null;
    this.state = !deps.packed ? { kind: 'source' } : supported ? { kind: 'idle' } : { kind: 'unsupported' };
  }

  private set(state: UpdateState): void {
    this.state = state;
    this.deps.changed();
  }

  /**
   * The daily check: asks when Auto-check is on and the check is due (`isDue`). Quiet: a failure leaves the state as it was, to be tried again tomorrow.
   */
  async checkIfDue(): Promise<void> {
    if (!this.deps.daily() || !isDue(this.deps.checkedAt(), this.now())) return;
    await this.check(true);
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }

  /** Reads releases.json for the newest release. `quiet`: the daily check, whose failure shows nothing. */
  async check(quiet = false): Promise<void> {
    const { kind } = this.state;
    if (kind === 'source' || kind === 'unsupported' || kind === 'checking' || kind === 'applying') return;
    const before = this.state;
    // saved before asking: a failure waits a day too, and a crash loop can't ask GitHub over and over
    this.deps.setCheckedAt(this.now());
    this.set({ kind: 'checking' });
    try {
      const release = await this.latest();
      this.release = release;
      if (!isNewer(release.version, this.deps.current)) return this.set({ kind: 'current' });
      const bundle = this.bundle!;
      this.set({
        kind: 'available',
        version: release.version,
        canApply: canReplace(bundle),
        folder: dirname(bundle),
        notes: release.notes,
      });
    } catch (error) {
      if (quiet) return this.set(before);
      this.set({ kind: 'failed', label: "Couldn't check for updates", detail: (error as Error).message });
    }
  }

  private latest(): Promise<Release> {
    const { app, fetch } = this.deps;
    return latestRelease({ name: app.name, asset: app.asset, userAgent: `${app.name}-app`, fetch });
  }

  async apply(): Promise<void> {
    const { state, release, bundle } = this;
    if (state.kind !== 'available' || !state.canApply || !release || !bundle) return;
    this.set({ kind: 'applying', version: release.version, progress: null });
    const { name } = this.deps.app;
    const workDir = mkdtempSync(join(this.deps.tempDir, `${name}-update-`));
    try {
      const staged = await this.download(release, workDir);
      const script = join(workDir, 'swap.sh');
      const relaunch = this.deps.relaunch ?? true;
      writeFileSync(script, swapScript({ name, pid: this.deps.pid, app: bundle, staged, workDir, relaunch }));
      this.deps.startScript(script);
      this.deps.quit();
    } catch (error) {
      rmSync(workDir, { recursive: true, force: true });
      this.set({ kind: 'failed', label: `Couldn't update to ${release.version}`, detail: (error as Error).message });
    }
  }

  /** The download's bytes, its progress told to the pages as they come (at most every PROGRESS_MS, and once whole). */
  private async receive(version: string, response: Response): Promise<Uint8Array> {
    if (!response.body) throw new Error('The download was empty.');
    // null: GitHub sent no size, so there is no share of it to tell
    const total = Number(response.headers.get('content-length')) || null;
    const progress = (received: number) => (total ? Math.min(1, received / total) : null);
    const chunks: Uint8Array[] = [];
    let received = 0;
    let told = 0;
    const reader = response.body.getReader();
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      const chunk = read.value;
      chunks.push(chunk);
      received += chunk.length;
      if (Date.now() - told >= PROGRESS_MS) {
        told = Date.now();
        this.set({ kind: 'applying', version, progress: progress(received) });
      }
    }
    this.set({ kind: 'applying', version, progress: progress(received) });
    return Buffer.concat(chunks);
  }

  /** Downloads and unpacks the release's app; its path, once its own version says it is that release. */
  private async download(release: Release, workDir: string): Promise<string> {
    const { app } = this.deps;
    const response = await this.deps.fetch(release.assetUrl, { headers: { 'User-Agent': `${app.name}-app` } });
    if (!response.ok) throw new Error(`The download answered ${response.status}.`);
    const zip = join(workDir, app.asset);
    writeFileSync(zip, await this.receive(release.version, response));
    await promisify(execFile)('ditto', ['-x', '-k', zip, join(workDir, 'new')]);
    const staged = join(workDir, 'new', `${app.bundle}.app`);
    const version = bundleVersion(staged);
    if (version !== release.version) {
      throw new Error(`The download is ${app.name} ${version ?? 'of no version'}, not ${release.version}.`);
    }
    return staged;
  }
}

/** Electron's app, as far as the updater needs it (taken as an argument, so this file needs no Electron) */
export interface ElectronApp {
  getVersion(): string;
  readonly isPackaged: boolean;
  getPath(name: 'temp'): string;
  quit(): void;
}

/** The updater's parts that come from Electron and the process: the same in every desktop app. */
export function electronParts(
  app: ElectronApp,
): Pick<
  UpdaterDeps,
  'current' | 'packed' | 'platform' | 'arch' | 'execPath' | 'pid' | 'tempDir' | 'fetch' | 'startScript' | 'quit'
> {
  return {
    current: app.getVersion(),
    packed: app.isPackaged,
    platform: process.platform,
    arch: process.arch,
    execPath: process.execPath,
    pid: process.pid,
    tempDir: app.getPath('temp'),
    fetch: (url, init) => fetch(url, init),
    // its own process group, so quitting the app leaves it running to swap the bundle
    startScript: (path) => spawn('/bin/sh', [path], { detached: true, stdio: 'ignore' }).unref(),
    quit: () => app.quit(),
  };
}

/** The daily check while the app runs: now, then every CHECK_TICK_MS (the store says whether a day has passed). Gives the way to stop it. */
export function checkDaily(updater: Pick<Updater, 'checkIfDue'>, tick: number = CHECK_TICK_MS): () => void {
  void updater.checkIfDue();
  const timer = setInterval(() => void updater.checkIfDue(), tick);
  return () => clearInterval(timer);
}
