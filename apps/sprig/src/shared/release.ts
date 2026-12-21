// Where sprig is published: its source (the About panel names it, as the AGPL asks of every copy)
// and the releases the app updates from. install.sh names the same repository and asset.

import type { DesktopApp } from '@quiver/desktop/app';

export const REPOSITORY = 'miha53cevic/sprig';
/** Its source, in quiver: REPOSITORY holds only the releases (and install.sh) */
export const SOURCE_URL = 'https://github.com/miha53cevic/quiver/tree/main/apps/sprig';
/** The macOS app, zipped, as scripts/release.ts attaches it to each release */
export const APP_ASSET = 'Sprig-darwin-arm64.zip';
/** Who the app is, to @quiver/desktop's updater and build steps */
export const APP: DesktopApp = { name: 'sprig', bundle: 'Sprig', repository: REPOSITORY, asset: APP_ASSET };
