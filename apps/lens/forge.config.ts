// The desktop app's build (@quiver/desktop's forgeConfig): `bun run app` runs it from the checkout, `bun run
// app:dist` packs it into release/Lens-<platform>-<arch>.
//
// The app is the CLI plus a shell around it (src/desktop). From the checkout the app runs the CLI's sources
// with bun; packed, it carries the same sources compiled into one executable, beside the app in its resources.

import { cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forgeConfig } from '@quiver/desktop/forge';
import { compileLens } from './scripts/compile.ts';
import { APP } from './src/desktop/shared/release.ts';

const root = dirname(fileURLToPath(import.meta.url));
const desktop = join(root, 'src', 'desktop');
/** The packed app's copy of lens, as built here before Forge packs it. */
const packed = join(root, 'dist', 'lens');

/** The packed app's copy of lens: the compiled lens (scripts/compile.ts), and the skills. */
async function packLens(): Promise<void> {
  await compileLens(join(packed, process.platform === 'win32' ? 'lens.exe' : 'lens'));
  cpSync(join(root, 'skills'), join(packed, 'skills'), { recursive: true });
}

export default forgeConfig({
  dir: root,
  name: APP.bundle,
  bundleId: 'dev.lens.app',
  icon: 'src/desktop/icons/icon',
  main: join(desktop, 'main', 'index.ts'),
  preload: join(desktop, 'preload.ts'),
  pages: ['shell', 'launcher', 'menu'].map((page) => ({
    name: page,
    entry: join(desktop, page, 'main.tsx'),
    html: join(desktop, page, page + '.html'),
  })),
  // running from the checkout uses the checkout's own CLI: only a pack carries a compiled one
  prePackage: packLens,
  extraResource: ['dist/lens'],
});
