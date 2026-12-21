// Where sprig is published: its source (the About panel names it, as the AGPL asks of every copy)
// and the releases the app updates from (quiver's, through releases.json). install.sh names the same asset.

import { sourceUrl, type AppBundle } from '@quiver/update';

/** Its source, in quiver */
export const SOURCE_URL = sourceUrl('sprig');
/** The macOS app, zipped, as scripts/release.ts attaches it to each release */
export const APP_ASSET = 'Sprig-darwin-arm64.zip';
/** Who the app is, to @quiver/update's updater and @quiver/desktop's build steps */
export const APP: AppBundle = { name: 'sprig', bundle: 'Sprig', asset: APP_ASSET };
