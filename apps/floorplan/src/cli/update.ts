// `floorplan update`, for the released binary (install.sh installs it). A
// release is made by hand with `bun run release` (scripts/release.ts): a release of quiver tagged
// floorplan-v<x.y.z> with one asset, the macOS (Apple silicon) binary, listed in quiver's
// releases.json. Update reads floorplan's entry there (@quiver/update, as the desktop apps do), and
// when it's newer downloads it beside this binary and renames it over (running planners keep the old
// file open). It only ever downloads from quiver's releases.
import { spawnSync } from 'node:child_process';
import { chmodSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isNewer, latestRelease as latest, type Release } from '@quiver/update';
import { PlannerError } from './paths.ts';

export const ASSET = 'floorplan-darwin-arm64';

/** More than any release's notes printed in a terminal: a longer body is cut */
const MAX_NOTES = 4000;

export { isNewer, type Release };

/**
 * The latest release, as quiver's releases.json says (`url` and `prefix`: a test's own server); the
 * package's failure as a PlannerError, so the command prints it.
 */
export async function latestRelease(
  options: { url?: string; prefix?: string; signal?: AbortSignal } = {},
): Promise<Release> {
  try {
    const release = await latest({ name: 'floorplan', asset: ASSET, userAgent: 'floorplan', ...options });
    return { ...release, notes: release.notes?.slice(0, MAX_NOTES) ?? null };
  } catch (error) {
    throw new PlannerError((error as Error).message);
  }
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
