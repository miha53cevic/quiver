// Who a desktop app is, as its releases name it: what the updater and the build steps need to know
// about it. Each app keeps its one value of this beside REPOSITORY and APP_ASSET (shared/release.ts).
// Pure: the app's pages import it too.

import { MONOREPO, tagOf } from '@quiver/release/manifest';

export interface DesktopApp {
  /** As the app writes its own name: in messages and temp folders ("lens") */
  name: string;
  /** The bundle's name without .app, as Forge packs it ("Lens": release/Lens-darwin-arm64/Lens.app) */
  bundle: string;
  /** The zipped app each release carries ("Lens-darwin-arm64.zip") */
  asset: string;
}

/** What the app's pages show of its update (the updater's state, in update.ts) */
export type UpdateState =
  | { kind: 'source' }
  | { kind: 'unsupported' }
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'available'; version: string; canApply: boolean; folder: string; notes: string | null }
  | { kind: 'applying'; version: string; progress: number | null }
  | { kind: 'failed'; label: string; detail: string };

/** A release's page on GitHub (quiver's, `<app>-v<x.y.z>`); null for anything but x.y.z, so no other address is ever built. */
export function releaseUrl(app: DesktopApp, version: string): string | null {
  return /^\d+\.\d+\.\d+$/.test(version)
    ? `https://github.com/${MONOREPO}/releases/tag/${tagOf(app.name, version)}`
    : null;
}

/** More than any release's notes: a body past it is cut, not shown whole */
const MAX_NOTES = 20_000;

/**
 * Release notes (a GitHub release's body, or a CHANGELOG section): release-please's for lens up to
 * 0.17.1, a plain list of commit subjects since (@quiver/release), made for reading in the app:
 * without the version's own heading (the page names it) and the commit links after each line.
 * Markdown still; empty when nothing is left.
 */
export function cleanNotes(markdown: string): string {
  return markdown
    .slice(0, MAX_NOTES)
    .split(/\r?\n/)
    .filter((line) => !/^##? \[?v?\d+\.\d+\.\d+/.test(line))
    .join('\n')
    .replace(/\s*\(\[[0-9a-f]{7,40}\]\([^)\s]*\)\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
