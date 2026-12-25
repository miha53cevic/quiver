import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lensDir, writeAtomic } from './summary/store.ts';
import type { PanelDock, RepoView } from './api/contract.ts';

// How the reader last left the review panel in this repository: where it was docked, how big each
// dock was, and whether it was closed. Kept in .lens/view.json (one file for the repository, every
// review's), and it wins over Settings' default dock (ViewSettings.panelDock), which holds until the
// reader moves the panel here. Clear saved data's `view` kind removes it.

export const REPO_VIEW_FILE = '.lens/view.json';

const DOCKS: readonly PanelDock[] = ['bottom', 'right'];
/** px: past these a size is no panel's */
const SIZE_MIN = 100;
const SIZE_MAX = 2000;

interface StoredRepoView extends RepoView {
  version: 1;
}

const isSize = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= SIZE_MIN && (value as number) <= SIZE_MAX;

/** The fields of `raw` that check, and the names of those that don't. */
export function checkRepoView(raw: unknown): { view: RepoView; bad: string[] } {
  const given = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const view: RepoView = {};
  const bad: string[] = [];
  if (DOCKS.includes(given.panelDock as PanelDock)) view.panelDock = given.panelDock as PanelDock;
  else if (given.panelDock !== undefined) bad.push('panelDock');
  if (typeof given.panelClosed === 'boolean') view.panelClosed = given.panelClosed;
  else if (given.panelClosed !== undefined) bad.push('panelClosed');
  const size = given.panelSize as Record<string, unknown> | undefined;
  if (size !== undefined) {
    const sizes = size && typeof size === 'object' ? Object.entries(size) : null;
    if (sizes && sizes.length > 0 && sizes.every(([dock, px]) => DOCKS.includes(dock as PanelDock) && isSize(px)))
      view.panelSize = Object.fromEntries(sizes);
    else bad.push('panelSize');
  }
  return { view, bad };
}

/** The repository's panel as last left; a broken file or another version is none. */
export function readRepoView(root: string): RepoView {
  const path = join(root, REPO_VIEW_FILE);
  if (!existsSync(path)) return {};
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as StoredRepoView;
    if (raw?.version !== 1) return {};
    return checkRepoView(raw).view;
  } catch {
    return {};
  }
}

/** `change` over what's kept: a dock's size replaces only that dock's. */
export function changeRepoView(root: string, change: RepoView): RepoView {
  const kept = readRepoView(root);
  const view: RepoView = {
    ...kept,
    ...change,
    ...(change.panelSize ? { panelSize: { ...kept.panelSize, ...change.panelSize } } : {}),
  };
  mkdirSync(lensDir(root), { recursive: true });
  const stored: StoredRepoView = { version: 1, ...view };
  writeAtomic(join(root, REPO_VIEW_FILE), JSON.stringify(stored, null, 2) + '\n');
  return view;
}
