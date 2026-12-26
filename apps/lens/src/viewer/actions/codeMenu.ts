// The code's own right-click menu (components/CodeMenu.tsx): ask about the lines, note them, copy
// them. It opens on a line of code only; everywhere else, and with Shift held, the browser's stays.

import { getState, update } from '../store.ts';
import { askSelection } from '../model/askContext.ts';
import { askSelLabel, codeRowAt, keepRow, selectionHas } from '../ask/selection.ts';
import { afterPress } from '@quiver/ui/Menu.tsx';
import { noteDone, noteFailure } from './status.ts';

/** A right-click on a line: inside the kept selection the menu acts on it, outside it the line becomes the selection. */
export function onContextMenu(event: MouseEvent): void {
  if (event.shiftKey && event.button === 2) return; // Shift right-click: the browser's own menu
  const row = codeRowAt(event.target);
  if (!row) return;
  event.preventDefault();
  if (!selectionHas(row)) keepRow(row);
  openContextMenu('code', event);
}

/** Opens a right-click menu where the pointer was, once the press is over (`afterPress`). */
export function openContextMenu(kind: 'code' | 'tab', event: MouseEvent): void {
  const at = { kind, x: event.clientX, y: event.clientY };
  update({ contextMenu: null });
  afterPress(() => update({ contextMenu: at }));
}

/** Esc, a click outside or a pick closed it. */
export function closeContextMenu(): void {
  update({ contextMenu: null });
}

/** What a pick asked to run once the menu is gone (a callback for the menu's close, not state anything shows) */
let afterClose: (() => void) | null = null;

/**
 * Runs `action` once the menu has closed and faded (`menuClosed`): for a pick that opens something under the menu (a
 * note's composer), which would otherwise be drawn beneath it while it fades.
 */
export function afterMenu(action: () => void): void {
  afterClose = action;
}

/** The menu's exit is over (MenuPanel's `onClosed`). */
export function menuClosed(): void {
  const action = afterClose;
  afterClose = null;
  action?.();
}

export async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    noteDone('Copied ' + what);
  } catch (error) {
    noteFailure("Couldn't copy " + what, (error as Error).message);
  }
}

export function copySelectedLines(): Promise<void> {
  const selection = askSelection(getState());
  if (!selection) return Promise.resolve();
  return copy(selection.lines.map((line) => line.text).join('\n') + '\n', 'the lines');
}

/** "src/a.ts:43–44": where the lines are, to paste in a chat. */
export function copySelectedPlace(): Promise<void> {
  const selection = askSelection(getState());
  if (!selection) return Promise.resolve();
  const place = askSelLabel(selection);
  return copy(place, place);
}
