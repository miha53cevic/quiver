// The app's build (@quiver/desktop's forgeConfig): `bun run app` runs it from the checkout, `bun run
// app:dist` packs it into release/Sprig-darwin-arm64.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forgeConfig } from '@quiver/desktop/forge';
import { APP } from './src/shared/release.ts';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');

export default forgeConfig({
  dir: root,
  name: APP.bundle,
  bundleId: 'dev.sprig.app',
  icon: 'src/icons/icon',
  main: join(src, 'main', 'index.ts'),
  preload: join(src, 'main', 'preload.ts'),
  pages: [{ name: 'app', entry: join(src, 'app', 'main.tsx'), html: join(src, 'app', 'app.html') }],
});
