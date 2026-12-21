// `bun run release <patch|minor|major> [--dry-run]`: @quiver/release (its header says every step),
// with sprig's build: the app packed and zipped (`bun run app:zip`), checked to say the new version.
// install.sh and the app's updater download that zip from quiver's releases.
import { join, resolve } from 'node:path';
import { bump, output, release, ReleaseError, run } from '@quiver/release';
import { APP, REPOSITORY } from '../src/shared/release.ts';

export { bump };

const REPO = resolve(import.meta.dir, '..');
const RELEASE = join(REPO, 'release');
const PLIST = join(RELEASE, `${APP.bundle}-darwin-arm64`, `${APP.bundle}.app`, 'Contents', 'Info.plist');

if (import.meta.main) {
  await release(
    {
      name: APP.name,
      dir: REPO,
      bridge: REPOSITORY,
      asset: join(RELEASE, APP.asset),
      // an Electron app can't answer --version headless: its Info.plist says it
      build(version) {
        run('bun', ['run', 'app:zip'], REPO);
        const said = output('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', PLIST], REPO);
        if (said !== version) throw new ReleaseError(`the app says ${said ?? 'nothing'}, not ${version}`);
      },
      released: 'The app offers it on its next update check.',
    },
    process.argv.slice(2),
  );
}
