// Folds: one by one, by category (the fold chips), all at once. And the Editor layout's changes, opened the same ways.

import type { FoldRegion } from '../../cli-app/model.ts';
import { changeRows, closableChanges, type CodeItem, rowKey } from '../rows.ts';
import { commit, getState, type LensState, toggled, update } from '../store.ts';
import { activeFile, filePlan, isEditor, isRegionOpen, regionKey, shownFile } from '../model/plans.ts';

export function toggleRegion(path: string, region: FoldRegion): void {
  update((state) => {
    const foldOverrides = new Map(state.foldOverrides);
    foldOverrides.set(regionKey(path, region), !isRegionOpen(state, path, region));
    return { foldOverrides };
  });
}

/** A fold chip: every region of the category opens (or folds) again, one-by-one choices included. */
export function setCategoryOpen(category: string, open: boolean): void {
  update((state) => ({
    openCats: toggled(state.openCats, category, open),
    heldFolds: new Set(),
    foldOverrides: new Map([...state.foldOverrides].filter(([key]) => !key.startsWith(category + '|'))),
  }));
}

/** The folds on screen: the open file's. */
export function foldScope(state: LensState): { path: string; regions: FoldRegion[] } | null {
  const file = activeFile(state);
  return file ? { path: file.file, regions: file.regions } : null;
}

// expand/collapse all keep the category chips in sync with the regions
export function expandAll(): void {
  update((state) => {
    const scope = foldScope(state);
    if (!scope) return {};
    const openCats = new Set(state.openCats);
    for (const region of scope.regions) openCats.add(region.category);
    const inScope = '|' + scope.path + ':';
    return {
      openCats,
      heldFolds: new Set(),
      foldOverrides: new Map([...state.foldOverrides].filter(([key]) => !key.includes(inScope))),
    };
  });
}

export function collapseAll(): void {
  update({ openCats: new Set(), foldOverrides: new Map(), heldFolds: new Set() });
}

/** The key (`regionKey`) of the shut fold around something on screen; null: there's none, or it's open. */
function shutFoldAround(element: HTMLElement, path: string): string | null {
  const fold = element.closest<HTMLElement>('.region');
  const startLine = Number(fold?.querySelector<HTMLElement>('.row[data-line]')?.dataset.line);
  if (!fold || !startLine || fold.classList.contains('open')) return null;
  return fold.dataset.cat + '|' + path + ':' + startLine;
}

/** The fold around a row on screen opens (a jump or a cite lands inside it). */
export function openFoldAround(row: HTMLElement, path: string) {
  const key = shutFoldAround(row, path);
  if (key) commit((state) => ({ foldOverrides: new Map(state.foldOverrides).set(key, true) }));
}

/** A card about to leave: the fold it kept open stays as it is (`heldFolds`). */
export function holdFoldAround(card: HTMLElement, path: string) {
  const key = shutFoldAround(card, path);
  if (key) update((state) => ({ heldFolds: toggled(state.heldFolds, key, true) }));
}

/** Editor layout: a change opens, with the fold around its removed lines, or closes. */
export function toggleChange(path: string, key: string, open: boolean): void {
  const keys = key.split('\n');
  commit((state) => {
    const openRemoved = new Set(state.openRemoved);
    for (const each of keys) {
      if (open) openRemoved.add(each);
      else openRemoved.delete(each);
    }
    return { openRemoved };
  });
  if (!open) return;
  const old = keys[0].slice(keys[0].lastIndexOf('|O') + 2);
  const row = document.querySelector<HTMLElement>('#code .row[data-old="' + old + '"]');
  if (row) openFoldAround(row, path);
}

/** Editor layout: before a jump looks for its row, the change it's removed in opens ("O5"; a line is always there). */
export function openRemovedRow(path: string, label: string): void {
  if (label.startsWith('O') && isEditor(getState()))
    commit((state) => ({ openRemoved: toggled(state.openRemoved, rowKey(path, label), true) }));
}

/** Editor layout: every change of the code on screen opens; all open already, they close. */
export function toggleAllChanges(): void {
  update((state) => {
    const code = shownCode(state);
    if (!code) return {};
    const { items, path, changed } = code;
    const changes = closableChanges(changeRows(items, new Set(changed), path, state.openRemoved, new Set()));
    const close = changes.every((change) => change.open);
    const openRemoved = new Set(state.openRemoved);
    for (const key of changes.flatMap((change) => change.key.split('\n'))) {
      if (close) openRemoved.delete(key);
      else openRemoved.add(key);
    }
    return { openRemoved };
  });
}

/** The code on screen: the open file's. */
function shownCode(state: LensState): { items: CodeItem[]; path: string; changed: readonly number[] } | null {
  const file = shownFile(state, activeFile(state));
  return file && { items: filePlan(state, file).items, path: file.file, changed: file.changedLines || [] };
}

export function expandGap(gapKey: string): void {
  update((state) => ({ expandedGaps: toggled(state.expandedGaps, gapKey, true) }));
}
