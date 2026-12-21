// `bun run release <patch|minor|major>`: makes a release from this Mac, by hand (no CI).
//
//   1. Checks: macOS, on quiver's main, nothing uncommitted, level with origin/main, gh logged in,
//      and no release of the new version on lens's repository yet.
//   2. `bun run test`.
//   3. Bumps package.json's version and puts the release's notes atop CHANGELOG.md (the app shows
//      its own version's section), then packs and zips the app (`bun run app:zip`), checking the
//      packed Lens.app says the new version; a failure puts both files back.
//   4. Commits `chore(lens): release v<x.y.z>`, tags it `lens-v<x.y.z>` in quiver, pushes main and
//      the tag.
//   5. `gh release create v<x.y.z>` on lens's own repository (REPOSITORY), with
//      release/Lens-darwin-arm64.zip and the notes: the subjects of the commits since the last
//      release that touch lens. install.sh and the app's updater download that zip from there.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP_ASSET, REPOSITORY } from '../src/desktop/shared/release.ts';

const APP = 'lens';
/** Where lens's source lives; REPOSITORY only holds its releases */
const MONOREPO = 'miha53cevic/quiver';
const REPO = resolve(import.meta.dir, '..');
/** The folders whose commits are lens's: its own (and, once lens uses them, quiver's shared packages) */
const PATHS = [REPO];
const RELEASE = join(REPO, 'release');
const ZIP = join(RELEASE, APP_ASSET);
const PLIST = join(RELEASE, 'Lens-darwin-arm64', 'Lens.app', 'Contents', 'Info.plist');
const PACKAGE = join(REPO, 'package.json');
const CHANGELOG = join(REPO, 'CHANGELOG.md');
const LEVELS = ['patch', 'minor', 'major'] as const;
type Level = (typeof LEVELS)[number];

/** package.json and CHANGELOG.md as they were before the bump, while a failure must put them back; null otherwise. */
let unbumped: { pkg: string; changelog: string } | null = null;

function restore(): void {
  if (unbumped === null) return;
  writeFileSync(PACKAGE, unbumped.pkg);
  writeFileSync(CHANGELOG, unbumped.changelog);
  unbumped = null;
}

function fail(message: string): never {
  restore();
  console.error(`release: ${message}`);
  process.exit(1);
}

/** Runs a command where the user sees it; stops the release when it fails. */
function run(command: string, args: string[]): void {
  console.log(`$ ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd: REPO, stdio: 'inherit' });
  if (result.status !== 0) fail(`${command} ${args[0]} failed`);
}

/** A command's output, trimmed; null when it fails. */
function output(command: string, args: string[]): string | null {
  const result = spawnSync(command, args, { cwd: REPO, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

export function bump(version: string, level: Level): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) fail(`package.json's version isn't x.y.z: ${version}`);
  const [major, minor, patch] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (level === 'major') return `${major + 1}.0.0`;
  if (level === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** The packed, zipped app, checked to carry `version`: an Electron app can't answer --version headless. */
function build(version: string): void {
  run('bun', ['run', 'app:zip']);
  const said = output('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', PLIST]);
  if (said !== version) fail(`the app says ${said ?? 'nothing'}, not ${version}`);
  console.log(`Built ${ZIP} (${version}).`);
}

/** The subjects of lens's commits since its last release, as a list. */
function notes(): string {
  const last = output('git', ['describe', '--tags', '--abbrev=0', '--match', `${APP}-v*`]);
  const range = last ? [`${last}..HEAD`] : [];
  const log = output('git', ['log', '--no-merges', '--format=- %s', ...range, '--', ...PATHS]) ?? '';
  const lines = log.split('\n').filter((line) => line && !/^- chore(\(\w+\))?: release v/.test(line));
  return lines.length ? lines.join('\n') : '- No changes listed.';
}

/** CHANGELOG.md with `version`'s section on top, in the heading shape `changelogSection` reads */
export function withSection(changelog: string, version: string, body: string, date: string): string {
  const heading = `## [${version}](https://github.com/${REPOSITORY}/releases/tag/v${version}) (${date})`;
  const at = changelog.search(/^## /m);
  const section = `${heading}\n\n${body}\n\n`;
  return at < 0 ? `${changelog.trimEnd()}\n\n${section}` : changelog.slice(0, at) + section + changelog.slice(at);
}

function release(level: Level): void {
  if (process.platform !== 'darwin') fail('releases are made on macOS (the app is packed and zipped there)');
  if (output('git', ['branch', '--show-current']) !== 'main') fail('not on main');
  if (output('git', ['status', '--porcelain']) !== '') fail('there are uncommitted changes');
  run('git', ['fetch', 'origin', 'main']);
  if (output('git', ['rev-parse', 'HEAD']) !== output('git', ['rev-parse', 'origin/main'])) {
    fail('main and origin/main differ; pull or push first');
  }
  if (output('gh', ['auth', 'status']) === null) fail('gh is not logged in (gh auth login)');

  const pkg = readFileSync(PACKAGE, 'utf8');
  const current = (JSON.parse(pkg) as { version: string }).version;
  const next = bump(current, level);
  const version = `v${next}`;
  const tag = `${APP}-${version}`;
  if (output('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`]) !== null) fail(`${tag} already exists`);
  if (output('gh', ['release', 'view', version, '--repo', REPOSITORY]) !== null) {
    fail(`${REPOSITORY} already has a release ${version}`);
  }

  run('bun', ['run', 'test']);

  const body = notes();
  const changelog = readFileSync(CHANGELOG, 'utf8');
  unbumped = { pkg, changelog };
  writeFileSync(PACKAGE, pkg.replace(`"version": "${current}"`, `"version": "${next}"`));
  writeFileSync(CHANGELOG, withSection(changelog, next, body, new Date().toISOString().slice(0, 10)));
  try {
    build(next);
  } catch (error) {
    restore();
    throw error;
  }
  run('git', ['add', 'package.json', 'CHANGELOG.md']);
  run('git', ['commit', '-m', `chore(${APP}): release ${version}`]);
  // committed: from here a failure leaves the bump in place
  unbumped = null;

  run('git', ['tag', '-a', tag, '-m', tag]);
  run('git', ['push', 'origin', 'main', `refs/tags/${tag}`]);
  const notesFile = join(RELEASE, 'notes.md');
  writeFileSync(notesFile, `${body}\n\nSource: https://github.com/${MONOREPO}/tree/${tag}\n`);
  // on lens's own repository, where install.sh and the updater look; gh makes the v-tag there
  run('gh', [
    'release',
    'create',
    version,
    ZIP,
    '--repo',
    REPOSITORY,
    '--target',
    'main',
    '--title',
    version,
    '--notes-file',
    notesFile,
  ]);
  console.log(`Released ${version}. The app offers it on its next update check.`);
}

if (import.meta.main) {
  const arg = process.argv[2];
  if ((LEVELS as readonly string[]).includes(arg ?? '')) release(arg as Level);
  else fail('usage: bun run release <patch|minor|major>');
}
