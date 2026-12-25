// How far the review got: the files viewed, and which one is next. The progress ring and the review
// pill show it.

import type { LensState } from '../store.ts';
import { fileViewKey, isTestFile, memo } from '../shared.ts';
import { changedSinceViewed } from './viewed.ts';
import { treeModel } from './tree.ts';

export interface Progress {
  done: number;
  total: number;
  /** Of those not done, the ones viewed before their code changed (model/viewed.ts) */
  changed: number;
  /** The open file is viewed */
  currentDone: boolean;
  /** The next one not viewed after the open one, or null when none is left after it: the review stops at the end */
  next: number | string | null;
  /** The open one is the first, or the last, in the list's order: Prev and Next stop there */
  atStart: boolean;
  atEnd: boolean;
}

/** The first not-yet-viewed entry after `current` in `order` (from the top when there's none open); null when there's none. */
function nextNotDone<T>(order: T[], current: T | null, isDone: (entry: T) => boolean): T | null {
  const at = current === null ? -1 : order.indexOf(current);
  return order.slice(at + 1).find((entry) => !isDone(entry)) ?? null;
}

/** Where the open entry sits in `order`: at its start, at its end. */
function ends<T>(order: T[], current: T | null): { atStart: boolean; atEnd: boolean } {
  const at = current === null ? -1 : order.indexOf(current);
  return { atStart: at <= 0, atEnd: at === -1 || at === order.length - 1 };
}

const buildFileProgress = memo(
  (
    files: LensState['data']['files'],
    hideTests: boolean,
    treeOrder: number[],
    viewedFiles: ReadonlySet<string>,
    active: number,
  ): Progress => {
    const isViewed = (fileIndex: number) => viewedFiles.has(fileViewKey(files[fileIndex]));
    const counted = files
      .map((_, fileIndex) => fileIndex)
      .filter((fileIndex) => !(hideTests && isTestFile(files[fileIndex].file)));
    // the tree's order first; files in closed folders after it
    const order = [...treeOrder, ...counted.filter((fileIndex) => !treeOrder.includes(fileIndex))];
    return {
      done: counted.filter(isViewed).length,
      total: counted.length,
      changed: counted.filter((fileIndex) => changedSinceViewed(viewedFiles, fileViewKey(files[fileIndex]))).length,
      currentDone: active >= 0 && isViewed(active),
      next: nextNotDone(order, active >= 0 ? active : null, isViewed),
      ...ends(order, active >= 0 ? active : null),
    };
  },
);

/** The files viewed, of those the tree lists (hide tests applies). */
export function fileProgress(state: LensState): Progress {
  return buildFileProgress(state.data.files, state.hideTests, treeModel(state).order, state.viewedFiles, state.active);
}

/** The whole diff's lines, as the code header counts a file's. */
export interface DiffLines {
  added: number;
  removed: number;
}

const buildDiffLines = memo((files: LensState['data']['files']): DiffLines => ({
  added: files.reduce((count, file) => count + (file.changedLines?.length ?? 0), 0),
  removed: files.reduce(
    (count, file) => count + (file.removals ?? []).reduce((lines, block) => lines + block.lines.length, 0),
    0,
  ),
}));

export function diffLines(state: LensState): DiffLines {
  return buildDiffLines(state.data.files);
}
