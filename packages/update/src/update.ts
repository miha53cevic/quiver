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

/** Release notes (an entry's notes in releases.json, or lens's own CHANGELOG section) made for reading in an app: cut past MAX_NOTES, runs of blank lines collapsed. Markdown still; empty when nothing is left. */
export function cleanNotes(markdown: string): string {
  return markdown
    .slice(0, MAX_NOTES)
    .replace(/\r\n/g, '\n')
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

/** What a desktop app's update row says (its words only: each app draws them its own way) */
export interface UpdateText {
  /** The row's name */
  title: string;
  /** What it means for the reader; `code` is between backticks (textParts) */
  line: string;
  /** The command that updates it by hand, shown when the app can't replace itself */
  command: string | null;
  /** While a check or a download runs: what's happening */
  busy: string | null;
  /** The row's button: a check (the first, or again) or the update; null: none */
  action: { kind: 'check' | 'apply'; label: string } | null;
}

export interface UpdateTextOptions {
  /** As the app writes its own name ("lens") */
  app: string;
  version: string;
  /** When it last checked (the updater's checkedAt, ms), said for an app that's up to date */
  checkedAt: number | null;
  /** Whether it checks once a day by itself */
  daily: boolean;
  /** What else an update's restart stops, said before it ("An agent running in a review stops.") */
  restartNote?: string;
  now?: number;
}

/** The words of an app's update row, for every state its updater can be in. */
export function updateText(state: UpdateState, options: UpdateTextOptions): UpdateText {
  const { app, version } = options;
  const none = { command: null, busy: null, action: null };
  const check = (label: string) => ({ ...none, action: { kind: 'check' as const, label } });
  switch (state.kind) {
    case 'source':
      return { ...none, title: `${app} ${version}`, line: 'Running from a checkout: `git pull` updates it.' };
    case 'unsupported':
      return {
        ...none,
        title: `${app} ${version}`,
        line: "This build doesn't update itself: releases carry only the Apple silicon Mac app.",
      };
    case 'idle':
      return {
        ...check('Check for updates'),
        title: `${app} ${version}`,
        line: options.daily
          ? 'Looks for a newer release on GitHub once a day, and when you ask.'
          : 'Looks for a newer release on GitHub when you ask, and nothing more.',
      };
    case 'checking':
      return { ...none, title: `${app} ${version}`, line: 'Looking for a newer release on GitHub.', busy: 'Checking…' };
    case 'current':
      return {
        ...check('Check again'),
        title: 'Up to date',
        line:
          `${app} ${version} is the latest release.` +
          (options.checkedAt === null ? '' : ` Checked ${ago(options.checkedAt, options.now ?? Date.now())}.`),
      };
    case 'available':
      return state.canApply
        ? {
            ...none,
            title: `${app} ${state.version} is available`,
            line: restarts(options),
            action: { kind: 'apply', label: 'Update and restart' },
          }
        : {
            ...none,
            title: `${app} ${state.version} is available`,
            line: `The app can't write to \`${state.folder}\`. Run this in a terminal to update it:`,
            command: installCommand(app),
          };
    case 'applying':
      return {
        ...none,
        title: `Updating to ${app} ${state.version}`,
        line: restarts(options),
        busy: 'Downloading…' + (state.progress === null ? '' : ` ${Math.round(state.progress * 100)}%`),
      };
    case 'failed':
      return { ...check('Check again'), title: state.label, line: state.detail };
  }
}

const restarts = ({ app, restartNote }: UpdateTextOptions) =>
  `${app} restarts and reopens your tabs as they were.` + (restartNote ? ' ' + restartNote : '');

/** "just now", "12 min ago", "3h ago", "yesterday", "4 days ago", then the date */
export function ago(at: number, now: number): string {
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const since = Math.max(0, now - at);
  if (since < minute) return 'just now';
  if (since < hour) return Math.floor(since / minute) + ' min ago';
  if (since < day) return Math.floor(since / hour) + 'h ago';
  if (since < 2 * day) return 'yesterday';
  if (since < 30 * day) return Math.floor(since / day) + ' days ago';
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** A line's words and its `code`, in order: what's between backticks is code */
export function textParts(line: string): { text: string; code: boolean }[] {
  return line
    .split('`')
    .map((text, index) => ({ text, code: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}
