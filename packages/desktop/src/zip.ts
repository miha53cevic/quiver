// The packed app (each app's `bun run app:dist`), zipped as its release attaches it. macOS only: ditto
// keeps the bundle's symlinks and its ad hoc signature, which a plain zip breaks. install.sh and the
// app's updater download it by this name.

import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DesktopApp } from './app.ts';

/** Zips `<release>/<Bundle>-darwin-arm64/<Bundle>.app` to `<release>/<asset>`; gives the zip's path. */
export function zipApp(app: DesktopApp, release: string): string {
  if (process.platform !== 'darwin') throw new Error('the app is zipped on macOS (ditto)');
  const bundle = join(release, `${app.bundle}-darwin-arm64`, `${app.bundle}.app`);
  if (!existsSync(bundle)) throw new Error('no packed app in release/: run `bun run app:dist` first');
  const zip = join(release, app.asset);
  rmSync(zip, { force: true });
  execFileSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', bundle, zip], { stdio: 'inherit' });
  return zip;
}
