// What the code shows: the folds' open state, and a file's row plan.

import type { FoldRegion, RemovedBlock } from '../../cli-app/model.ts';
import type { LensState } from '../store.ts';
import { isDiffMode, memo, type ViewFile } from '../shared.ts';
import {
  type CodeItem,
  fileSpans,
  oldLineNumbers,
  pairRows,
  planCode,
  type RemovedLine,
  type SplitItem,
} from '../rows.ts';
import { ignoringWhitespace } from '../whitespace.ts';

/** "category|path:startLine" — a fold chip resets its category's one-by-one folds by the prefix. */
export function regionKey(path: string, region: FoldRegion): string {
  return region.category + '|' + path + ':' + region.startLine;
}

export function isRegionOpen(
  state: Pick<LensState, 'foldOverrides' | 'openCats'>,
  path: string,
  region: FoldRegion,
): boolean {
  return state.foldOverrides.get(regionKey(path, region)) ?? state.openCats.has(region.category);
}

/** The regions a plan shows as folds. */
export function planRegions(items: CodeItem[]): FoldRegion[] {
  return items.flatMap((item) => (item.kind === 'region' ? [item.region] : []));
}

/** The code shows old and new side by side: the reader's switch, for a diff (a set of paths has no old side). */
export function isSplit(state: Pick<LensState, 'sideBySide' | 'inEditor' | 'data'>): boolean {
  return state.sideBySide && isDiffMode(state.data) && !isEditor(state);
}

/** The code reads as the file is now, its changes in the gutter: picked, for a diff. */
export function isEditor(state: Pick<LensState, 'inEditor' | 'data'>): boolean {
  return state.inEditor && isDiffMode(state.data);
}

export type Layout = 'split' | 'unified' | 'editor';

export const LAYOUTS: Layout[] = ['split', 'unified', 'editor'];

export const isLayout = (value: string): value is Layout => (LAYOUTS as string[]).includes(value);

export function layoutOf(state: LensState): Layout {
  return isEditor(state) ? 'editor' : isSplit(state) ? 'split' : 'unified';
}

/** Hunks only, as the Code view follows it: the Editor layout shows the whole file. */
export function showsHunksOnly(state: LensState): boolean {
  return state.hunksOnly && !isEditor(state);
}

/** Long lines wrap: the reader's switch, or until it's set, side by side only (its halves are narrow). */
export function wrapsLines(state: Pick<LensState, 'wrapLines' | 'sideBySide' | 'inEditor' | 'data'>): boolean {
  return state.wrapLines ?? isSplit(state);
}

/** The plan has the removed lines: side by side they're its left side, the Editor layout opens them one change at a time. */
export function showsRemoved(state: Pick<LensState, 'showRemoved' | 'sideBySide' | 'inEditor' | 'data'>): boolean {
  return state.showRemoved || isSplit(state) || isEditor(state);
}

const oldLinesCache = new WeakMap<ViewFile, number[]>();

/**
 * A plan's side-by-side rows, paired by the changed lines it marks. Components memoize it with
 * the plan, so a fold toggle re-renders only the rows it changes.
 */
export function splitRows(items: CodeItem[], file: ViewFile | null, changedLines: ReadonlySet<number>): SplitItem[] {
  let oldLines: number[] = [];
  if (file) {
    oldLines = oldLinesCache.get(file) ?? oldLineNumbers(file);
    oldLinesCache.set(file, oldLines);
  }
  return pairRows(items, changedLines, oldLines);
}

export interface FilePlan {
  items: CodeItem[];
}

const buildFilePlan = memo(
  (file: ViewFile, hunksOnly: boolean, expanded: ReadonlySet<string>, showRemoved: boolean): FilePlan => {
    // Old-side lines the diff removed, keyed by the new-side line they follow.
    const removedAfter = removedByLine(showRemoved ? removedLines(file.removals || []) : []);
    const spans = fileSpans(file, hunksOnly, expanded);
    return { items: planCode(spans, file.regions, (afterLine) => removedAfter.get(afterLine) || []) };
  },
);

/** `file` as the code draws it: with Ignore whitespace, its whitespace-only changes are unchanged lines. */
export function shownFile<File extends ViewFile | null>(state: Pick<LensState, 'ignoreWhitespace'>, file: File): File {
  return state.ignoreWhitespace && file ? (ignoringWhitespace(file) as File) : file;
}

/** The plan for `file` as shownFile gives it. */
export function filePlan(state: LensState, file: ViewFile): FilePlan {
  return buildFilePlan(file, showsHunksOnly(state), state.expandedGaps, showsRemoved(state));
}

export function activeFile(state: LensState): ViewFile | null {
  return state.data.files[state.active] ?? null;
}

/** A file's removed blocks, each line with its old line number. */
function removedLines(blocks: RemovedBlock[]): { afterLine: number; lines: RemovedLine[] }[] {
  return blocks.map((block) => ({
    afterLine: block.afterLine,
    lines: block.lines.map((text, offset) => ({ text, old: block.oldStart + offset })),
  }));
}

/** The removed lines blocks show after each line, keyed by the line they follow. */
function removedByLine(blocks: { afterLine: number; lines: RemovedLine[] }[]): Map<number, RemovedLine[]> {
  const removedAfter = new Map<number, RemovedLine[]>();
  for (const block of blocks)
    removedAfter.set(block.afterLine, (removedAfter.get(block.afterLine) || []).concat(block.lines));
  return removedAfter;
}

// memoized, one per source: a selector gets the same array back while the code stays the same
const fileCategories = memo((regions: FoldRegion[]) => [...new Set(regions.map((region) => region.category))]);

/** The categories that fold in the open file (the fold chips). */
export function foldCategories(state: LensState): string[] {
  const file = activeFile(state);
  return file ? fileCategories(file.regions) : [];
}
