/// <reference path="./viewer-bundle.d.ts" />
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { bundlePage, type PageBundle } from '@quiver/ui/bundle.ts';

const webDir = dirname(fileURLToPath(import.meta.url));
/** The viewer's page: src/viewer, beside src/cli-app. */
const entry = join(webDir, '..', '..', '..', 'viewer', 'main.tsx');

/**
 * The module the compiled `lens` (scripts/compile.ts) carries the viewer in, bundled ahead of
 * time, so the binary needs neither the viewer's sources nor a bundler run on each start. It
 * exists only in the binary: from source, the import fails and the viewer is bundled fresh.
 */
export const VIEWER_MODULE = 'lens:viewer-bundle';

export type ViewerBundle = PageBundle;

/** The viewer bundled ahead of time, when this is the compiled `lens`. */
async function prebuiltViewer(): Promise<ViewerBundle | null> {
  try {
    // VIEWER_MODULE, spelled out: the bundler only follows an import it can read
    return (await import('lens:viewer-bundle')).default;
  } catch {
    return null;
  }
}

/**
 * The viewer's browser code (src/viewer), bundled when the server starts (@quiver/ui's bundlePage):
 * lens has no build step.
 */
export async function bundleViewer(prebuilt = prebuiltViewer): Promise<ViewerBundle> {
  return (await prebuilt()) ?? bundlePage(entry);
}
