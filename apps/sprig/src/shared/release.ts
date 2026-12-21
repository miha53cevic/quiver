// Where sprig is published: its source (the About panel names it, as the AGPL asks of every copy)
// and the releases the app updates from (quiver's, through releases.json). install.sh names the same asset.

import type { DesktopApp } from '@quiver/desktop/app';

/** The repository sprig was released on before quiver: only the bridge release goes there */
export const REPOSITORY = 'miha53cevic/sprig';
/** Its source, in quiver */
export const SOURCE_URL = 'https://github.com/miha53cevic/quiver/tree/main/apps/sprig';
/** The macOS app, zipped, as scripts/release.ts attaches it to each release */
export const APP_ASSET = 'Sprig-darwin-arm64.zip';
/** Who the app is, to @quiver/desktop's updater and build steps */
export const APP: DesktopApp = { name: 'sprig', bundle: 'Sprig', asset: APP_ASSET };
