// How every quiver app releases: `bun run release <patch|minor|major> [--dry-run]` in the app's
// folder, by the user on their Mac (no CI). Each app's scripts/release.ts hands `release` what is its
// own: its name, the file it attaches, how it builds it, and anything it checks or writes first.
//
//   1. Checks: macOS, on quiver's main, nothing uncommitted, level with origin/main, gh logged in, no
//      tag or release of the new version yet, and the app's own `checks`.
//   2. `bun run test` in the app's folder, then in each package it ships (`shippedPackages`).
//   3. Bumps package.json's version, sets the app's entry in quiver's releases.json (manifest.ts:
//      what every updater and install.sh reads), lets the app write what goes with it (`prepare`:
//      lens's CHANGELOG.md), then `build`s; a failure puts every file back.
//   4. Commits `chore(<app>): release v<x.y.z>` and tags it `<app>-v<x.y.z>`.
//   5. Pushes the tag alone and publishes the GitHub release of it on quiver with the asset and the
//      notes (the subjects of the commits since the app's last tag that touch it).
//   6. Pushes main last: releases.json reaches readers only once the release it names exists.
//
// `--dry-run` does 1–3, then prints what 4–6 would do and puts the files back: nothing is
// committed, pushed or published.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { assetUrl, MONOREPO, tagOf, withEntry } from './manifest.ts';

const LEVELS = ['patch', 'minor', 'major'] as const;
export type Level = (typeof LEVELS)[number];

export interface ReleaseApp {
  /** As the tags and commit scopes name it ("lens") */
  name: string;
  /** The app's folder in quiver */
  dir: string;
  /** The file each release attaches, once built (its name is the one releases.json and install.sh name) */
  asset: string;
  /** Checks of its own, before anything changes (floorplan's model downloads) */
  checks?(): void | Promise<void>;
  /** What goes with the bump: the files it writes (in the app's folder, put back on a failure or after a dry run), and how */
  prepare?: { files: string[]; write(version: string, notes: string): void };
  /** Builds the asset at package.json's (bumped) version and checks it says so; throws when it can't */
  build(version: string): void | Promise<void>;
  /** The last line, once released */
  released: string;
}

export class ReleaseError extends Error {}

export function bump(version: string, level: Level): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) throw new ReleaseError(`package.json's version isn't x.y.z: ${version}`);
  const [major, minor, patch] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (level === 'major') return `${major + 1}.0.0`;
  if (level === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** Commit subjects as release notes: without the release commits themselves, and never empty. */
export function notesFrom(log: string): string {
  const lines = log.split('\n').filter((line) => line && !/^- chore(\(\w+\))?: release v/.test(line));
  return lines.length ? lines.join('\n') : '- No changes listed.';
}

/** Runs a command where the user sees it; throws when it fails. */
export function run(command: string, args: string[], cwd: string): void {
  console.log(`$ ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) throw new ReleaseError(`${command} ${args[0]} failed`);
}

/** A command's output, trimmed; null when it fails. */
export function output(command: string, args: string[], cwd: string, input?: string): string | null {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', input });
  return result.status === 0 ? result.stdout.trim() : null;
}

/**
 * The folders of the quiver packages an app ships: the `workspace:` ones its package.json's `dependencies` list
 * (its devDependencies are its scripts').
 */
export function shippedPackages(dir: string, root: string): string[] {
  const read = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T;
  const folders = new Map<string, string>();
  for (const name of readdirSync(join(root, 'packages'))) {
    const file = join(root, 'packages', name, 'package.json');
    if (existsSync(file)) folders.set(read<{ name: string }>(file).name, dirname(file));
  }
  const { dependencies = {} } = read<{ dependencies?: Record<string, string> }>(join(dir, 'package.json'));
  return Object.entries(dependencies)
    .flatMap(([name, version]) => {
      const folder = folders.get(name);
      return folder && version.startsWith('workspace:') ? [folder] : [];
    })
    .sort();
}

/** The subjects of the app's commits since its last release, as a list. */
function notes(app: ReleaseApp): string {
  const last = output('git', ['describe', '--tags', '--abbrev=0', '--match', `${app.name}-v*`], app.dir);
  const range = last ? [`${last}..HEAD`] : [];
  return notesFrom(output('git', ['log', '--no-merges', '--format=- %s', ...range, '--', app.dir], app.dir) ?? '');
}

async function releaseApp(app: ReleaseApp, level: Level, dryRun: boolean): Promise<void> {
  const { dir } = app;
  const git = (...args: string[]) => output('git', args, dir);
  // a dry run only warns: it can be tried on a branch, with changes, or before quiver has a remote
  const check = (ok: boolean, message: string) => {
    if (ok) return;
    if (!dryRun) throw new ReleaseError(message);
    console.warn(`release: ${message} (a release would stop here)`);
  };
  if (process.platform !== 'darwin') throw new ReleaseError('releases are made on macOS');
  check(git('branch', '--show-current') === 'main', 'not on main');
  check(git('status', '--porcelain') === '', 'there are uncommitted changes');
  const fetched = output('git', ['fetch', 'origin', 'main'], dir) !== null;
  check(
    fetched && git('rev-parse', 'HEAD') === git('rev-parse', 'origin/main'),
    'main and origin/main differ; pull or push first',
  );
  check(output('gh', ['auth', 'status'], dir) !== null, 'gh is not logged in (gh auth login)');

  const packagePath = join(dir, 'package.json');
  const pkg = readFileSync(packagePath, 'utf8');
  const current = (JSON.parse(pkg) as { version: string }).version;
  const next = bump(current, level);
  const version = `v${next}`;
  const tag = tagOf(app.name, next);
  if (git('rev-parse', '-q', '--verify', `refs/tags/${tag}`) !== null) throw new ReleaseError(`${tag} already exists`);
  if (output('gh', ['release', 'view', tag, '--repo', MONOREPO], dir) !== null) {
    throw new ReleaseError(`${MONOREPO} already has a release ${tag}`);
  }
  await app.checks?.();

  const root = git('rev-parse', '--show-toplevel');
  if (!root) throw new ReleaseError("couldn't find quiver's root");
  // the app's tests don't run those of the packages it ships, and their code ships with it
  for (const folder of [dir, ...shippedPackages(dir, root)]) {
    console.log(`\nrelease: testing ${relative(root, folder)}`);
    run('bun', ['run', 'test'], folder);
  }

  const body = notes(app);
  const manifestPath = join(root, 'releases.json');
  const manifest = readFileSync(manifestPath, 'utf8');
  /** Each file the release changes, as it was: put back on a failure, or after a dry run */
  const before = new Map<string, string>([
    [packagePath, pkg],
    [manifestPath, manifest],
  ]);
  for (const path of app.prepare?.files ?? []) before.set(join(dir, path), readFileSync(join(dir, path), 'utf8'));
  const restore = () => before.forEach((text, path) => writeFileSync(path, text));
  try {
    writeFileSync(packagePath, pkg.replace(`"version": "${current}"`, `"version": "${next}"`));
    const entry = { version: next, tag, asset: assetUrl(tag, basename(app.asset)), notes: body };
    writeFileSync(manifestPath, withEntry(manifest, app.name, entry));
    app.prepare?.write(next, body);
    await app.build(next);
  } catch (error) {
    restore();
    throw error;
  }

  const files = [...before.keys()].map((path) => relative(dir, path));
  const notesDir = mkdtempSync(join(tmpdir(), `${app.name}-release-`));
  const notesFile = join(notesDir, 'notes.md');
  // of the tag just pushed: --verify-tag stops gh making one of its own
  const publish = [
    'release',
    'create',
    tag,
    app.asset,
    '--repo',
    MONOREPO,
    '--title',
    `${app.name} ${version}`,
    '--notes-file',
    notesFile,
    '--verify-tag',
  ];
  if (dryRun) {
    restore();
    rmSync(notesDir, { recursive: true, force: true });
    console.log(`\n--dry-run: built ${app.asset} at ${next}; put ${files.join(', ')} back. A release would now:`);
    console.log(`  git commit -m "chore(${app.name}): release ${version}"  (${files.join(', ')})`);
    console.log(`  git tag -a ${tag}; git push origin refs/tags/${tag}`);
    console.log(`  gh ${publish.join(' ')}`);
    console.log(`  git push origin main   (releases.json now names ${tag})`);
    console.log(`\nNotes:\n${body}`);
    return;
  }

  run('git', ['add', ...files], dir);
  run('git', ['commit', '-m', `chore(${app.name}): release ${version}`], dir);
  // committed: from here a failure leaves the bump in place, and running again finds the tag
  run('git', ['tag', '-a', tag, '-m', tag], dir);
  run('git', ['push', 'origin', `refs/tags/${tag}`], dir);
  writeFileSync(notesFile, `${body}\n\nSource: https://github.com/${MONOREPO}/tree/${tag}\n`);
  try {
    run('gh', publish, dir);
  } finally {
    rmSync(notesDir, { recursive: true, force: true });
  }
  // last: the updaters read releases.json from main, and the release it names now exists
  run('git', ['push', 'origin', 'main'], dir);
  console.log(`Released ${tag}. ${app.released}`);
}

/** `bun run release <patch|minor|major> [--dry-run]`, from an app's scripts/release.ts */
export async function release(app: ReleaseApp, args: string[]): Promise<void> {
  const level = args.find((arg) => (LEVELS as readonly string[]).includes(arg)) as Level | undefined;
  try {
    if (!level) throw new ReleaseError('usage: bun run release <patch|minor|major> [--dry-run]');
    await releaseApp(app, level, args.includes('--dry-run'));
  } catch (error) {
    if (!(error instanceof ReleaseError)) throw error;
    console.error(`release: ${error.message}`);
    process.exit(1);
  }
}
