// The review pill: mark the open file viewed and move on to the next one.

import { getState } from '../store.ts';
import { fileProgress } from '../model/progress.ts';
import { openFile, stepFile } from './tabs.ts';
import { toggleFileViewed } from './prefs.ts';

/** "Viewed · next file": the open file is marked viewed, and the next one not viewed yet opens (the last one stays). */
export function viewedNextFile(): void {
  const state = getState();
  if (!fileProgress(state).currentDone) toggleFileViewed(state.active);
  const next = fileProgress(getState()).next;
  if (typeof next === 'number') openFile(next);
}

/** The next file not viewed yet, or simply the next file when none after it is (stopping at the last). */
export function nextFile(): void {
  const next = fileProgress(getState()).next;
  if (typeof next === 'number') openFile(next);
  else stepFile(1);
}
