// The agent's answers: where their cites and their change chips go.

import type { AskQuestion } from '../../cli-app/ask/session.ts';
import { getState } from '../store.ts';
import { jumpToLine } from '../actions/views.ts';
import { openFile } from '../actions/tabs.ts';

/** A cite: its line in the code. */
export function askOpenCite(file: string, line: number): void {
  const fileIndex = getState().data.files.findIndex((candidate) => candidate.file === file);
  if (fileIndex >= 0) jumpToLine(fileIndex, line);
}

/** A question's chip: back to its file. */
export function askGoto(question: AskQuestion): void {
  const fileIndex = getState().data.files.findIndex((file) => file.file === question.file);
  if (fileIndex >= 0) openFile(fileIndex);
}
