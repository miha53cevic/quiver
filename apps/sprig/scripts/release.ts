// `bun run release <patch|minor|major> [--dry-run]`: @quiver/release (its header says every step),
// with sprig's build: the app packed and zipped, checked to say the new version (@quiver/desktop's desktopBuild).
// install.sh and the app's updater download that zip from quiver's releases.
import { join, resolve } from 'node:path';
import { desktopBuild } from '@quiver/desktop/build';
import { bump, release } from '@quiver/release';
import { APP } from '../src/shared/release.ts';

export { bump };

const REPO = resolve(import.meta.dir, '..');
const RELEASE = join(REPO, 'release');

if (import.meta.main) {
  await release(
    {
      name: APP.name,
      dir: REPO,
      asset: join(RELEASE, APP.asset),
      build: desktopBuild(APP, REPO),
      released: 'The app offers it on its next update check.',
    },
    process.argv.slice(2),
  );
}
