// How every quiver app finds its own update, and what its pages show of one: its entry in quiver's
// releases.json (@quiver/release/manifest), read from quiver's own releases only, compared as x.y.z,
// at most once a day unless the reader asks. Taking the update is each kind of app's own: a desktop
// app's bundle swap is ./bundle, floorplan's binary replaces itself. Pure (fetch is the platform's):
// the apps' pages, their Electron main processes and floorplan's binary all import it.

import { DOWNLOAD_PREFIX, isNewer, MANIFEST_URL, MONOREPO, readEntry, tagOf } from '@quiver/release/manifest';

export { isNewer };

/** Who a desktop app is, as its releases name it: what the updater and the build steps need to know about it */
export interface AppBundle {
  /** As the app writes its own name: in tags, messages and temp folders ("lens") */
  name: string;
  /** The bundle's name without .app, as Forge packs it ("Lens": release/Lens-darwin-arm64/Lens.app) */
  bundle: string;
  /** The zipped app each release carries ("Lens-darwin-arm64.zip") */
  asset: string;
}

/** What a desktop app's pages show of its update (the updater's state, in bundle.ts) */
export type UpdateState =
  | { kind: 'source' }
  | { kind: 'unsupported' }
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'available'; version: string; canApply: boolean; folder: string; notes: string | null }
  | { kind: 'applying'; version: string; progress: number | null }
  | { kind: 'failed'; label: string; detail: string };

/** Between two daily checks: any check counts, the reader's own and one that failed */
export const CHECK_EVERY_MS = 24 * 60 * 60_000;
/** How often a running app looks whether the daily check is due */
export const CHECK_TICK_MS = 6 * 60 * 60_000;

/** Whether the daily check is due: never asked (`last` null), a day since, or the clock went back past the last ask. */
export function isDue(last: number | null, now: number): boolean {
  return last === null || now < last || now - last >= CHECK_EVERY_MS;
}

/** An app's source in quiver (its About panel names it, as the AGPL asks of every copy) */
export const sourceUrl = (name: string): string => `https://github.com/${MONOREPO}/tree/main/apps/${name}`;

/** The README's one-line install of an app: it also updates an install the app itself can't replace */
export const installCommand = (name: string): string =>
  `curl -fsSL https://raw.githubusercontent.com/${MONOREPO}/main/apps/${name}/install.sh | sh`;

/** A release's page on GitHub (quiver's, `<app>-v<x.y.z>`); null for anything but x.y.z, so no other address is ever built. */
export function releaseUrl(name: string, version: string): string | null {
  return /^\d+\.\d+\.\d+$/.test(version) ? `https://github.com/${MONOREPO}/releases/tag/${tagOf(name, version)}` : null;
}

/** The version whose notes the app shows: the update offered or being taken, else its own. */
export function notesVersion(state: UpdateState, current: string): string {
  return state.kind === 'available' || state.kind === 'applying' ? state.version : current;
}

/** More than any release's notes: a body past it is cut, not shown whole */
const MAX_NOTES = 20_000;

/**
 * Release notes (an entry's notes in releases.json, or a CHANGELOG section) made for reading in an app:
 * without the version's own heading (`## [x.y.z]…`: the page names it) and the commit links after a
 * line (` ([sha](url))`, as release-please wrote lens's up to 0.17.1). Markdown still; empty when
 * nothing is left.
 */
export function cleanNotes(markdown: string): string {
  return markdown
    .slice(0, MAX_NOTES)
    .split(/\r?\n/)
    .filter((line) => !/^##? \[?v?\d+\.\d+\.\d+/.test(line))
    .join('\n')
    .replace(/\s*\(\[[0-9a-f]{7,40}\]\([^)\s]*\)\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface Release {
  /** x.y.z, without the tag's v */
  version: string;
  /** The download address of the file the release carries */
  assetUrl: string;
  /** Its notes (markdown, cleaned); null when it has none */
  notes: string | null;
}

/** releases.json's entry for an app: its version, its `asset` on quiver's releases (`prefix`: a test's own server) and notes; null when it has none. */
export function readRelease(
  manifest: unknown,
  name: string,
  asset: string,
  prefix: string = DOWNLOAD_PREFIX,
): Release | null {
  const entry = readEntry(manifest, name, asset, prefix);
  if (!entry) return null;
  return { version: entry.version, assetUrl: entry.asset, notes: cleanNotes(entry.notes) || null };
}

export interface LatestOptions {
  name: string;
  /** The file the app takes from a release */
  asset: string;
  /** Who asks, as GitHub sees it ("lens-app", "floorplan") */
  userAgent: string;
  fetch?: (url: string, init?: RequestInit) => Promise<Response>;
  signal?: AbortSignal;
  /** Where releases.json is read, and where downloads must be (tests point both at their own server) */
  url?: string;
  prefix?: string;
}

/** The app's latest release, as quiver's releases.json says; throws, with a reason a reader can act on, when it can't say. */
export async function latestRelease({
  name,
  asset,
  userAgent,
  fetch = globalThis.fetch,
  signal,
  url = MANIFEST_URL,
  prefix = DOWNLOAD_PREFIX,
}: LatestOptions): Promise<Release> {
  let response: Response;
  try {
    // no token: a public repository's files need none, and an app carries no secret
    response = await fetch(url, { headers: { 'User-Agent': userAgent }, signal });
  } catch {
    throw new Error("couldn't reach GitHub to check for an update");
  }
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for quiver's releases.json`);
  const release = readRelease(await response.json().catch(() => null), name, asset, prefix);
  if (!release) throw new Error(`quiver's releases.json has no ${name} release with ${asset}`);
  return release;
}
