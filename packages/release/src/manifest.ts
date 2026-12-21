// releases.json at quiver's root: each app's newest release, which every updater and install.sh
// reads (from raw.githubusercontent.com, so no API and no rate limit) instead of a repository's
// `releases/latest`, which in one repository of several apps names whichever shipped last.
// The release (release.ts) rewrites its app's entry, in the release commit, pushed only once the
// GitHub release it names exists. Pure: the apps' pages and floorplan's binary import it too.

export const MONOREPO = 'miha53cevic/quiver';
export const MANIFEST_URL = `https://raw.githubusercontent.com/${MONOREPO}/main/releases.json`;
/** Where every release's files are: an updater downloads from nowhere else */
export const DOWNLOAD_PREFIX = `https://github.com/${MONOREPO}/releases/download/`;

export interface ManifestEntry {
  /** x.y.z */
  version: string;
  /** quiver's tag for it, `<app>-v<x.y.z>` */
  tag: string;
  /** The download address of the file the release carries */
  asset: string;
  /** The release's notes, as Markdown */
  notes: string;
}

export type Manifest = Record<string, ManifestEntry>;

export const tagOf = (app: string, version: string): string => `${app}-v${version}`;
export const assetUrl = (tag: string, file: string, prefix: string = DOWNLOAD_PREFIX): string =>
  `${prefix}${tag}/${file}`;

/** x.y.z (a leading v allowed) as numbers; null for anything else, a pre-release among them */
function parts(version: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/** Whether `candidate` is a later release than `current`; false when either isn't x.y.z. */
export function isNewer(candidate: string, current: string): boolean {
  const next = parts(candidate);
  const now = parts(current);
  if (!next || !now) return false;
  for (let index = 0; index < 3; index++) {
    if (next[index] !== now[index]) return next[index]! > now[index]!;
  }
  return false;
}

/** `app`'s entry, only when it is whole and names its own tag and `file` on quiver's releases (`prefix`:
 * a test's own server); null otherwise. */
export function readEntry(
  manifest: unknown,
  app: string,
  file: string,
  prefix: string = DOWNLOAD_PREFIX,
): ManifestEntry | null {
  if (typeof manifest !== 'object' || manifest === null) return null;
  const entry = (manifest as Record<string, unknown>)[app];
  if (typeof entry !== 'object' || entry === null) return null;
  const { version, tag, asset, notes } = entry as Record<string, unknown>;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) return null;
  if (tag !== tagOf(app, version) || asset !== assetUrl(tag, file, prefix)) return null;
  return { version, tag, asset, notes: typeof notes === 'string' ? notes : '' };
}

/** The manifest's text with `app`'s entry set; every other entry kept as it was. */
export function withEntry(text: string, app: string, entry: ManifestEntry): string {
  const manifest = (text.trim() ? JSON.parse(text) : {}) as Manifest;
  return `${JSON.stringify({ ...manifest, [app]: entry }, null, 2)}\n`;
}
