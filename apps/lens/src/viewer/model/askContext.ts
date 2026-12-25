// What an Ask question is about: the open file, and the selection in it.

import type { LensState } from '../store.ts';
import { baseName, fileViewKey } from '../shared.ts';
import { activeFile } from './plans.ts';
import type { Finding } from './signals.ts';

export interface AskContext {
  /** The change and its code: a selection kept in it goes when a refresh brings other code */
  key: string;
  file: string;
  unitId: string | null;
  label: string;
}

/** The open file; null with none open. */
export function askContext(state: LensState): AskContext | null {
  const file = activeFile(state);
  // the file's name: the selection chip next to it carries the full path
  return file ? { key: 'f:' + fileViewKey(file), file: file.file, unitId: null, label: baseName(file.file) } : null;
}

const NO_FINDINGS: Finding[] = [];

/**
 * The findings that go along with a question (AskRequest): only a question about a unit carries its
 * own, and the page asks about files, so none.
 */
export function askFindings(_state: LensState): Finding[] {
  return NO_FINDINGS;
}

/** The kept selection, when it belongs to the open change. */
export function askSelection(state: LensState) {
  const context = askContext(state);
  const selection = state.ask.selection;
  return selection && context && selection.key === context.key ? selection : null;
}
