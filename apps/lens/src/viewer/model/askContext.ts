// What an Ask question is about: the open file, and the selection in it.

import type { LensState } from '../store.ts';
import { baseName, fileViewKey } from '../shared.ts';
import { activeFile } from './plans.ts';

export interface AskContext {
  /** The change and its code: a selection kept in it goes when a refresh brings other code */
  key: string;
  file: string;
  label: string;
}

/** The open file; null with none open. */
export function askContext(state: LensState): AskContext | null {
  const file = activeFile(state);
  // the file's name: the selection chip next to it carries the full path
  return file ? { key: 'f:' + fileViewKey(file), file: file.file, label: baseName(file.file) } : null;
}

/** The kept selection, when it belongs to the open change. */
export function askSelection(state: LensState) {
  const context = askContext(state);
  const selection = state.ask.selection;
  return selection && context && selection.key === context.key ? selection : null;
}
