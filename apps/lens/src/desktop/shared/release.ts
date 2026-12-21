// Where lens is published (main process and pages alike): its source (the About panel names it, as the AGPL asks of every copy) and
// the releases the app updates from (quiver's, through releases.json). install.sh names the same asset.

import { cleanNotes, type DesktopApp } from '@quiver/desktop/app';

/** The repository lens was released on before quiver: only the bridge release goes there */
export const REPOSITORY = 'miha53cevic/lens';
/** Its source, in quiver */
export const SOURCE_URL = 'https://github.com/miha53cevic/quiver/tree/main/apps/lens';
/** The macOS app, zipped, as scripts/release.ts attaches it to each release */
export const APP_ASSET = 'Lens-darwin-arm64.zip';
/** Who the app is, to @quiver/desktop's updater and build steps */
export const APP: DesktopApp = { name: 'lens', bundle: 'Lens', asset: APP_ASSET };
/** The README's one-line install: it also updates an app the app itself can't replace */
export const INSTALL_COMMAND = `curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/lens/install.sh | sh`;

/** One version's section of CHANGELOG.md, cleaned; null when it has none. */
export function changelogSection(changelog: string, version: string): string | null {
  const lines = changelog.split(/\r?\n/);
  const heading = (line: string) => /^## \[?v?(\d+\.\d+\.\d+)/.exec(line)?.[1] ?? null;
  const start = lines.findIndex((line) => heading(line) === version);
  if (start < 0) return null;
  const end = lines.findIndex((line, index) => index > start && heading(line) !== null);
  return cleanNotes(lines.slice(start + 1, end < 0 ? undefined : end).join('\n')) || null;
}
