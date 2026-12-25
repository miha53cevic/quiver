// lens viewer: keyboard shortcuts (listed in the ? help, KEY_GROUPS in components/KeysDialog/const.ts).

import { getState } from './store.ts';
import { activeFile, isEditor, wrapsLines } from './model/plans.ts';
import { treeModel } from './model/tree.ts';
import { isBusy } from './model/status.ts';
import { closeTab, pinTab, stepFile } from './actions/tabs.ts';
import { collapseAll, expandAll, toggleAllChanges } from './actions/folds.ts';
import { openKeys, openSearch, openSettings } from './actions/dialogs.ts';
import { togglePanel } from './actions/agentReview.ts';
import { refresh } from './actions/session.ts';
import {
  setHideTests,
  setHunksOnly,
  setShowRemoved,
  setIgnoreWhitespace,
  nextLayout,
  setSideBySide,
  setWrapLines,
  setWordDiff,
  toggleFileViewed,
  toggleNav,
} from './actions/prefs.ts';
import { openInEditor } from './actions/editor.ts';
import { stepNote } from './actions/noteSteps.ts';
import { askOpenAndFocus, askToggle } from './ask/rail.ts';
import { isDiffMode } from './shared.ts';

/** Every key a shortcut takes. */
const SHORTCUT_KEYS = [
  '?',
  ',',
  'x',
  'd',
  'i',
  'l',
  'z',
  'E',
  's',
  'r',
  'e',
  'c',
  'h',
  't',
  'a',
  'N',
  '\\',
  'j',
  'k',
  'w',
  'm',
  'o',
  'p',
  '/',
];

/** Shows the nav (if it's collapsed, and remembers that) and focuses one of its filters. */
function focusFilter(selector: string) {
  if (getState().navCollapsed) toggleNav();
  document.querySelector<HTMLInputElement>(selector)?.focus();
}

export function onKeyDown(event: KeyboardEvent): void {
  // ⌘P / Ctrl+P opens the search palette from anywhere (and suppresses print); with ⇧, on the file paths
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'p') {
    event.preventDefault();
    openSearch(undefined, event.shiftKey ? { files: true } : undefined);
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  // keys go to text fields and selects; a clicked checkbox (viewed, a fold chip) keeps focus but takes no letters
  const target = event.target;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
  if (target instanceof HTMLInputElement && target.type !== 'checkbox') return;
  if (document.querySelector('[role="dialog"][data-open]')) return; // a dialog takes its own Esc (ui/Modal)
  if (!SHORTCUT_KEYS.includes(event.key)) return;
  // a shortcut acts on the page, not on what was clicked last: drop that focus, or the browser rings it now that keys are in use
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

  const state = getState();
  // the file tree's keys only when there's a tree
  const hasNav = treeModel(state).hasTree;
  const diffMode = isDiffMode(state.data);
  switch (event.key) {
    case '?':
      openKeys();
      event.preventDefault();
      break;
    case ',':
      openSettings();
      event.preventDefault();
      break;
    case 'N':
      stepNote(1);
      break;
    case 'j':
      stepFile(1);
      break;
    case 'k':
      stepFile(-1);
      break;
    case 'w':
      if (state.active >= 0) closeTab(state.active);
      break;
    case 'm':
      toggleFileViewed(state.active);
      break;
    case 'o':
      if (activeFile(state)) pinTab(state.active);
      break;
    case 'p':
      togglePanel();
      break;
    case '/':
      if (hasNav) {
        focusFilter('#file-filter');
        event.preventDefault();
      }
      break;
    case 's':
      if (hasNav) toggleNav();
      break;
    case 'e':
      expandAll();
      break;
    case 'c':
      collapseAll();
      break;
    case 'h':
      if (diffMode) setHunksOnly(!state.hunksOnly);
      break;
    case 'x':
      if (isEditor(state)) toggleAllChanges();
      else if (diffMode) setShowRemoved(!state.showRemoved);
      break;
    case 'd':
      if (diffMode) setWordDiff(!state.wordDiff);
      break;
    case 'i':
      if (diffMode) setIgnoreWhitespace(!state.ignoreWhitespace);
      break;
    case 'l':
      if (diffMode && state.editorLayout) nextLayout();
      else if (diffMode) setSideBySide(!state.sideBySide);
      break;
    case 'E':
      if (state.editor) void openInEditor();
      break;
    case 'z':
      setWrapLines(!wrapsLines(state));
      break;
    case 't':
      if (treeModel(state).testsPresent) setHideTests(!state.hideTests);
      break;
    case 'r':
      if (state.data.canRefresh && !isBusy(state, 'refresh')) refresh();
      break;
    case 'a':
      // keys never reach here from the Ask input, so an open rail closes
      if (state.ask.open) askToggle();
      else askOpenAndFocus();
      event.preventDefault(); // the "a" mustn't land in the textarea
      break;
    case '\\':
      askToggle();
      break;
  }
}
