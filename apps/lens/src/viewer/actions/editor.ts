// Open in editor: the server hands the file and a line to the editor picked in Settings → General.
// A hand-off only; with no editor picked, nothing offers it.

import { EDITOR_NAMES, type EditorId } from '@quiver/tools/editorIds';
import { getState, update, type LensState } from '../store.ts';
import { askSelection } from '../model/askContext.ts';
import { activeFile } from '../model/plans.ts';
import { api, tracked } from './status.ts';
import { saveView } from './viewSettings.ts';

export function setEditor(editor: EditorId | null): void {
  update({ editor });
  void saveView({ editor });
}

/**
 * Where the open file opens: the first new-side line of the selection in it, else its first change,
 * else its top. Null with no file open.
 */
export function editorPlace(state: LensState): { file: string; line: number } | null {
  const open = activeFile(state);
  if (!open) return null;
  const file = open.file;
  const selected = askSelection(state);
  const picked = selected?.file === file ? selected.lines.find((line) => line.side === 'new' && line.n !== null) : null;
  if (picked?.n) return { file, line: picked.n };
  return { file, line: open.changedLines?.[0] ?? 1 };
}

export function openInEditor(): Promise<boolean> {
  const state = getState();
  const place = editorPlace(state);
  const editor = state.editor;
  if (!place || !editor) return Promise.resolve(false);
  const name = EDITOR_NAMES[editor];
  return tracked(
    { id: 'editor', label: 'Opening in ' + name + '…', failed: "Couldn't open it in " + name },
    async () => {
      await api('POST /api/editor', { body: { editor, ...place } });
    },
  );
}
