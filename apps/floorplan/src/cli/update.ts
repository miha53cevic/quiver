// `floorplan update`, for the released binary (install.sh installs it). A
// release is made by hand with `bun run release` (scripts/release.ts): a release of quiver tagged
// floorplan-v<x.y.z> with one asset, the macOS (Apple silicon) binary, listed in quiver's
// releases.json (@quiver/release/manifest). Update reads floorplan's entry there, and when it's
// newer downloads it beside this binary and renames it over (running planners keep the old file
// open). It only ever downloads from quiver's releases.
import { spawnSync } from 'node:child_process';
import { chmodSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DOWNLOAD_PREFIX, isNewer, MANIFEST_URL, readEntry } from '@quiver/release/manifest';
import { PlannerError } from './paths.ts';

export const ASSET = 'floorplan-darwin-arm64';

/** More than any release's notes: a longer body is cut */
const MAX_NOTES = 4000;

export { isNewer };

export interface Release {
  /** x.y.z, without the tag's v */
  version: string;
  /** The binary's download address */
  assetUrl: string;
  /** Its notes, trimmed; empty when none */
  notes: string;
}

/** releases.json's floorplan entry: its version, binary and notes, or null when it has none (or names a binary
 * anywhere but quiver's releases). */
export function parseRelease(manifest: unknown, prefix: string = DOWNLOAD_PREFIX): Release | null {
  const entry = readEntry(manifest, 'floorplan', ASSET, prefix);
  if (!entry) return null;
  return { version: entry.version, assetUrl: entry.asset, notes: entry.notes.trim().slice(0, MAX_NOTES) };
}

/** The latest release, as quiver's releases.json says. */
export async function latestRelease(
  url: string = MANIFEST_URL,
  prefix: string = DOWNLOAD_PREFIX,
  signal?: AbortSignal,
): Promise<Release> {
  let response: Response;
  try {
    // no token: a public repository's releases need none, and the binary carries no secret
    response = await fetch(url, {
      headers: { 'user-agent': 'floorplan' },
      signal,
    });
  } catch {
    throw new PlannerError("couldn't reach GitHub to check for an update");
  }
  if (!response.ok) throw new PlannerError(`GitHub answered ${response.status} for quiver's releases.json`);
  const release = parseRelease(await response.json().catch(() => null), prefix);
  if (!release) throw new PlannerError(`quiver's releases.json has no floorplan release with ${ASSET}`);
  return release;
}

/**
 * Downloads the release's binary beside `target` and renames it over `target`, once it says it's
 * the version it should be. Nothing is replaced when any step fails.
 */
export async function replaceBinary(target: string, release: Release): Promise<void> {
  const temp = join(dirname(target), `.floorplan-${release.version}-${process.pid}`);
  try {
    let response: Response;
    try {
      response = await fetch(release.assetUrl, { headers: { 'user-agent': 'floorplan' } });
    } catch {
      throw new PlannerError(`couldn't download ${release.assetUrl}`);
    }
    if (!response.ok) throw new PlannerError(`the download answered ${response.status}`);
    try {
      writeFileSync(temp, new Uint8Array(await response.arrayBuffer()));
    } catch {
      throw new PlannerError(`can't write to ${dirname(target)}`);
    }
    chmodSync(temp, 0o755);
    const said = spawnSync(temp, ['--version'], { encoding: 'utf8', timeout: 30_000 });
    if (said.status !== 0 || said.stdout.trim() !== release.version) {
      throw new PlannerError(`the downloaded binary isn't floorplan ${release.version}; nothing was replaced`);
    }
    renameSync(temp, target);
  } finally {
    rmSync(temp, { force: true });
  }
}
