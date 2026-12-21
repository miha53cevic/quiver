// A desktop app's release build (@quiver/release's `build`): the app packed and zipped (its
// `bun run app:zip`), then checked to say the version being released. An Electron app can't answer
// --version headless, so its Info.plist says it. macOS only (plutil), as releases are.

import { join } from 'node:path';
import { output, ReleaseError, run } from '@quiver/release';

type Bundle = { bundle: string; asset: string };

/** The packed app's Info.plist, under the app's folder `dir` (Forge's release/<Bundle>-darwin-arm64) */
export const bundlePlist = (app: Bundle, dir: string): string =>
  join(dir, 'release', `${app.bundle}-darwin-arm64`, `${app.bundle}.app`, 'Contents', 'Info.plist');

/** Throws unless the packed app says `version`. */
export function checkBuilt(app: Bundle, dir: string, version: string): void {
  const said = output('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', bundlePlist(app, dir)], dir);
  if (said !== version) throw new ReleaseError(`the app says ${said ?? 'nothing'}, not ${version}`);
}

/** The `build` of a desktop app's release, its folder `dir`. */
export function desktopBuild(app: Bundle, dir: string): (version: string) => void {
  return (version) => {
    run('bun', ['run', 'app:zip'], dir);
    checkBuilt(app, dir, version);
  };
}
