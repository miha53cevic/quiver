// The reader's notes: written under the lines they select, kept by the server per review (.lens/notes/),
// edited and resolved in place. Only the reader writes them; lens copies the ones with a kind for
// the agent when the reader asks (model/realConcerns.ts) and sends nothing anywhere itself.

import type { NoteKind, ReaderNote } from '../../cli-app/notes/store.ts';
import type { NewNote } from '../../cli-app/api/contract.ts';
import { commit, getState, update } from '../store.ts';
import { askSelection } from '../model/askContext.ts';
import { fileByPath, fileText, placeOn } from '../model/notes.ts';
import { setAsk } from '../ask/rail.ts';
import type { RealConcerns } from '../model/realConcerns.ts';
import { holdFoldAround } from './folds.ts';
import { api, noteDone, noteFailure, tracked } from './status.ts';
import { growClosed, growOpen, pop } from '@quiver/ui/motion.ts';

const NOTE_INPUT = 'note-input';

function focusComposer() {
  document.getElementById(NOTE_INPUT)?.focus();
}

/**
 * A note on the kept selection: the composer opens under its last line. It takes one side: the new
 * code's lines when it has any, else the removed ones (a run of them, as a note's lines are).
 */
export function startNote(): void {
  const state = getState();
  const selection = askSelection(state);
  const file = selection && fileByPath(state.data, selection.file);
  if (!selection || !file) {
    noteDone('Select the lines to note', 'then right-click them');
    return;
  }
  const side = selection.lines.some((line) => line.side === 'new' && line.n !== null) ? 'new' : 'old';
  const numbers = selection.lines.filter((line) => line.side === side && line.n !== null).map((line) => line.n!);
  if (numbers.length === 0) return;
  const { lines, removed } = fileText(file);
  const start = Math.min(...numbers);
  const last = Math.max(...numbers);
  let end = start;
  // removed lines a selection takes across two hunks aren't one run: the note takes the first
  if (side === 'new') end = last;
  else while (end < last && removed.has(end + 1)) end++;
  const text = [];
  for (let line = start; line <= end; line++) text.push((side === 'new' ? lines[line - 1] : removed.get(line)) ?? '');
  const label = (side === 'new' ? 'N' : 'O') + end;
  commit({ noteDraft: { file: file.file, side, start, end, lines: text, label, editing: null } });
  // the lines have their note now: the Ask chip mustn't keep pointing at them
  setAsk({ selection: null });
  document.getSelection()?.removeAllRanges();
  focusComposer();
  growOpen(document.getElementById('note-composer'));
}

/** The note's composer opens where it is now, with its kind and text. */
export function editNote(note: ReaderNote): void {
  const file = fileByPath(getState().data, note.file);
  const placed = file && placeOn(file, note);
  if (!placed) return;
  const { file: path, side, lines } = note;
  commit({
    noteDraft: { file: path, side, start: placed.start, end: placed.end, lines, label: placed.label, editing: note },
  });
  focusComposer();
}

export function cancelNote(): void {
  const draft = getState().noteDraft;
  // another note may have been started while this one closes: that one stays
  const close = () => update((state) => (state.noteDraft === draft ? { noteDraft: null } : {}));
  // an edit goes back to the note's card, in its place
  if (draft?.editing) close();
  else growClosed(document.getElementById('note-composer'), close);
}

/** Keeps the draft as a note, or the edit of one. A failure leaves the composer as it was. */
export async function saveNote(kind: NoteKind, text: string): Promise<boolean> {
  const draft = getState().noteDraft;
  if (!draft || !text.trim()) return false;
  const editing = draft.editing;
  return tracked({ id: 'note', label: 'Saving the note…', failed: "Couldn't save the note" }, async () => {
    const { file, side, start, end, lines } = draft;
    const body: NewNote = { file, side, start, end, lines, kind, text };
    const answer = editing
      ? await api('POST /api/notes/:id', { id: editing.id, body: { kind, text } })
      : await api('POST /api/notes', { body });
    update({ notes: answer.notes, noteDraft: null });
    noteDone(editing ? 'Note saved' : 'Note added', 'it goes along when you copy for your agent');
  });
}

/** Done with it: the note goes. */
export async function resolveNote(note: ReaderNote): Promise<void> {
  await tracked({ id: 'note', label: 'Resolving the note…', failed: "Couldn't resolve the note" }, async () => {
    const answer = await api('DELETE /api/notes/:id', { id: note.id });
    // its card closes first, so the code slides up under it instead of jumping
    const card = [...document.querySelectorAll<HTMLElement>('#code [data-note]')].find(
      (element) => element.dataset.note === note.id,
    );
    // a fold the card kept open stays open
    if (card) holdFoldAround(card, note.file);
    await new Promise<void>((done) => growClosed(card ?? null, done));
    update((state) => ({
      notes: answer.notes,
      noteDraft: state.noteDraft?.editing?.id === note.id ? null : state.noteDraft,
    }));
    noteDone('Note resolved');
  });
}

/** How long a copy button says "Copied" */
const COPIED_FOR_MS = 1200;
/** The timer that takes "Copied" back: a resource, not state */
let copiedTimer: ReturnType<typeof setTimeout> | null = null;

/** The handoff's text on the clipboard, for the reader to paste to their agent; `button` pops as it lands. */
export async function copyForAgent(handoff: RealConcerns, button?: Element | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(handoff.text);
    if (copiedTimer) clearTimeout(copiedTimer);
    update({ handoffCopied: true });
    pop(button ?? null);
    copiedTimer = setTimeout(() => {
      copiedTimer = null;
      update({ handoffCopied: false });
    }, COPIED_FOR_MS);
    // the button says it was copied: the status bar needn't
    return true;
  } catch (error) {
    noteFailure("Couldn't copy the notes", (error as Error).message);
    return false;
  }
}
