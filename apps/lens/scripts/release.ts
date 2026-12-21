// `bun run release <patch|minor|major> [--dry-run]`: @quiver/release (its header says every step),
// with lens's own two: the release's notes go atop CHANGELOG.md first (the app shows its own
// version's section), and the build is the app packed and zipped, checked to say the new version
// (@quiver/desktop's desktopBuild). install.sh and the app's updater download that zip from quiver's releases.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { desktopBuild } from '@quiver/desktop/build';
import { bump, release } from '@quiver/release';
import { releaseUrl } from '@quiver/update';
import { APP } from '../src/desktop/shared/release.ts';

export { bump };

const REPO = resolve(import.meta.dir, '..');
const RELEASE = join(REPO, 'release');
const CHANGELOG = join(REPO, 'CHANGELOG.md');

/** CHANGELOG.md with `version`'s section on top, in the heading shape `changelogSection` reads */
export function withSection(changelog: string, version: string, body: string, date: string): string {
  const heading = `## [${version}](${releaseUrl(APP.name, version)}) (${date})`;
  const at = changelog.search(/^## /m);
  const section = `${heading}\n\n${body}\n\n`;
  return at < 0 ? `${changelog.trimEnd()}\n\n${section}` : changelog.slice(0, at) + section + changelog.slice(at);
}

if (import.meta.main) {
  await release(
    {
      name: APP.name,
      dir: REPO,
      asset: join(RELEASE, APP.asset),
      prepare: {
        files: ['CHANGELOG.md'],
        write(version, notes) {
          const today = new Date().toISOString().slice(0, 10);
          writeFileSync(CHANGELOG, withSection(readFileSync(CHANGELOG, 'utf8'), version, notes, today));
        },
      },
      build: desktopBuild(APP, REPO),
      released: 'The app offers it on its next update check.',
    },
    process.argv.slice(2),
  );
}
