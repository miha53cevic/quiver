// A desktop app's Forge config (its forge.config.ts): `bun run app` (electron-forge start) builds it from the
// checkout, `bun run app:dist` (electron-forge package) packs it into release/<Bundle>-<platform>-<arch>, a
// folder you run it from. No installer and unsigned: builds for your own machines. Forge runs under Bun (the
// apps' scripts pass --bun), since the hook bundles with Bun.build.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { bundlePage } from '@quiver/ui/bundle.ts';

/** A page of the app: its React entry and its HTML, served as <name>.html, .js and .css (security.ts lists them) */
export interface AppPage {
  name: string;
  entry: string;
  html: string;
}

export interface DesktopApp {
  /** The app's folder: dist/ and release/ are made here */
  dir: string;
  /** The bundle's name (Lens, Sprig): release/<name>-darwin-arm64/<name>.app */
  name: string;
  bundleId: string;
  /** icon.icns on macOS, icon.ico on Windows, without the extension (@quiver/desktop's makeIcons makes both) */
  icon: string;
  /** The main process's entry, bundled to dist/main.mjs (package.json's "main") */
  main: string;
  /** The preload's, bundled to dist/preload.cjs: a sandboxed preload is CommonJS */
  preload: string;
  pages: AppPage[];
  /** Before a pack only (not a start): what else goes beside the app, as lens's compiled CLI */
  prePackage?: () => Promise<void>;
  /** Folders put in the packed app's resources (Forge's extraResource) */
  extraResource?: string[];
}

/** What goes into the app itself: package.json and the few files the build makes, no node_modules. */
const APP_FILES = /^(|\/package\.json|\/dist|\/dist\/[^/]+\.(mjs|cjs|js|css|html))$/;

/** The app's own code: the main process, the preload, and its pages, into dist/. */
export async function buildApp(app: DesktopApp): Promise<void> {
  const dist = join(app.dir, 'dist');
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  const node = { target: 'node' as const, external: ['electron'], throw: true };
  await Bun.build({ ...node, entrypoints: [app.main], format: 'esm', naming: 'main.mjs', outdir: dist });
  await Bun.build({ ...node, entrypoints: [app.preload], format: 'cjs', naming: 'preload.cjs', outdir: dist });
  for (const page of app.pages) {
    const { script, css } = await bundlePage(page.entry);
    writeFileSync(join(dist, page.name + '.js'), script);
    writeFileSync(join(dist, page.name + '.css'), css);
    cpSync(page.html, join(dist, page.name + '.html'));
  }
}

export function forgeConfig(app: DesktopApp): ForgeConfig {
  return {
    outDir: 'release',
    packagerConfig: {
      name: app.name,
      appBundleId: app.bundleId,
      appCategoryType: 'public.app-category.developer-tools',
      icon: app.icon,
      asar: true,
      prune: false,
      ignore: (path) => !APP_FILES.test(path),
      ...(app.extraResource && { extraResource: app.extraResource }),
    },
    makers: [],
    hooks: {
      // before a start and before a pack
      generateAssets: () => buildApp(app),
      ...(app.prePackage && { prePackage: app.prePackage }),
    },
    plugins: [
      // The fuses change the executable. On Apple silicon, which refuses to run one whose signature doesn't
      // match, the plugin signs it again ad hoc (no certificate) by itself.
      new FusesPlugin({
        version: FuseVersion.V1,
        // the app is never run as plain Node
        [FuseV1Options.RunAsNode]: false,
        [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
        [FuseV1Options.EnableNodeCliInspectArguments]: false,
        [FuseV1Options.OnlyLoadAppFromAsar]: true,
        // cookie encryption stays off: on macOS it asks the Keychain for a key, which makes an app without a
        // certificate prompt for the login password
        [FuseV1Options.EnableCookieEncryption]: false,
      }),
    ],
  };
}
