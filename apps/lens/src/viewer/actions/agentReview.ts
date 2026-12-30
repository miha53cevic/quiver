// The agent's review: running it, the review panel (its tab, dock, size, closed or maximized), the
// reader's verdicts, and the jumps from a finding or a drawing to its line in the code.

import { commit, type ConcernMark, getState, type PanelDock, type PanelTab, update } from '../store.ts';
import { type PlacedFinding, panelFills, panelShown, reviewPhase } from '../model/review.ts';
import { activeFile } from '../model/plans.ts';
import { unitById } from '../model/signals.ts';
import { jumpToLine, landOn, stampWatcher } from './views.ts';
import { holdFoldAround, openRemovedRow } from './folds.ts';
import { openFile } from './tabs.ts';
import { saveMark } from './marks.ts';
import { saveRepoView } from './viewSettings.ts';
import { api, tracked } from './status.ts';
import { check } from '../../ui/poll.ts';
import { growClosed, growOpen, slideIn } from '@quiver/ui/motion.ts';

/** The picked agent starts writing the review; the stamp poll follows the run from there. */
export function runAgentReview(): Promise<boolean> {
  return tracked({ id: 'agent-review', label: 'Starting the agent…', failed: "Couldn't start the agent" }, async () => {
    await api('POST /api/agent/review');
    update({ agentRun: { running: true, error: null } });
    void check(stampWatcher.id);
  });
}

/**
 * A worktree with the review's end checked out (the review's `checkout`), made by lens or found: the
 * review can be written there. The desktop app opens the review in it, in a tab of its own.
 */
export function reviewInWorktree(): Promise<boolean> {
  return tracked({ id: 'worktree', label: 'Making the worktree…', failed: "Couldn't make the worktree" }, async () => {
    const { review } = await api('POST /api/worktree');
    update((state) => ({ data: { ...state.data, review } }));
  });
}

// The panel's place, size and whether it's closed are kept for the repository (saveRepoView): the
// next review opens it as it was left.

/** Opened or closed: the state, and kept for the repository when it changed */
function setPanelClosed(panelClosed: boolean): void {
  if (getState().panelClosed === panelClosed) return;
  update({ panelClosed });
  void saveRepoView({ panelClosed });
}

/** The first review landed by itself: the panel slides out of its edge, so the reader sees where the code went. */
export function panelArrived(): void {
  const state = getState();
  if (!panelShown(state) || panelFills(state) || state.panelClosed) return;
  const panel = document.getElementById('review-panel');
  if (state.panelDock === 'right') slideIn(panel, 'right');
  else growOpen(panel);
}

/** The panel folds to its tab row, or opens again (p, its ✕, the header's Review). */
export function togglePanel(): void {
  const state = getState();
  // with no file open it is the editor: there's nothing to fold it under
  if (!panelShown(state) || panelFills(state)) {
    if (state.panelMax) update({ panelMax: false });
    return;
  }
  setPanelClosed(!state.panelClosed);
}

export function showPanelTab(panelTab: PanelTab): void {
  update({ panelTab });
  setPanelClosed(false);
}

export function togglePanelMax(): void {
  update((state) => ({ panelMax: !state.panelMax }));
  setPanelClosed(false);
}

export function setPanelDock(panelDock: PanelDock): void {
  update({ panelDock, panelMax: false });
  void saveRepoView({ panelDock });
}

/** The panel's edge was dragged or stepped: the size of the dock it's in */
export function setPanelSize(width: number): void {
  const { panelDock } = getState();
  // whole px: the server keeps no fractions
  const size = Math.round(width);
  update((state) => ({ panelSize: { ...state.panelSize, [panelDock]: size } }));
  void saveRepoView({ panelSize: { [panelDock]: size } });
}

export function showDrawing(id: string): void {
  update({ panelDrawing: id });
}

/**
 * What the status bar's review notices open: the review, once there is one, else the header's dropdown,
 * which says what to do.
 */
export function openReview(): void {
  const state = getState();
  if (reviewPhase(state) === 'done' && panelShown(state)) {
    setPanelClosed(false);
    return;
  }
  document.getElementById('review-more')?.click();
}

/**
 * A line of the code ("N12", "O5") in sight: its file open, a fold or hidden stretch over it open, a
 * removed line's change open (editor layout), scrolled to and flashed.
 */
export function jumpToLabel(path: string, label: string): void {
  const fileIndex = getState().data.files.findIndex((file) => file.file === path);
  if (fileIndex < 0) return;
  // a maximized panel hides the code the jump is for
  if (getState().panelMax) update({ panelMax: false });
  if (label.startsWith('N')) return jumpToLine(fileIndex, Number(label.slice(1)));
  openFile(fileIndex);
  // the file's rows must be drawn before its removed line can be found in them
  commit({});
  openRemovedRow(path, label);
  const row = document.querySelector<HTMLElement>('#code .row[data-old="' + label.slice(1) + '"]');
  if (row) landOn(row, path, label);
}

/** A finding from the panel: its line in the code, its card shown (also a dismissed one). */
export function openFinding(placed: PlacedFinding): void {
  update({ focusedFinding: placed.finding.key });
  jumpToLabel(placed.path, placed.label);
}

/** A drawing's step: the line it cites in its unit, or the unit's first line when it cites none. */
export function openCite(unitId: string, label: string | null): void {
  const unit = unitById(getState().data.review, unitId);
  if (!unit) return;
  const first = unit.changedLines[0] ?? unit.ranges[0]?.start;
  const line = label ?? (first !== undefined ? 'N' + first : null);
  if (line) jumpToLabel(unit.displayFile, line);
}

// A finding goes along to the agent, as a note does, until the reader dismisses it ("dismissed",
// kept for the review by the server). The same mark again takes it back (Restore). `key` is the finding's (`findings` in
// model/signals.ts). A dismissed card leaves the code (addFindingMarks), closing first so the code slides up; the one
// the panel opened stays, with Restore.
export function setMark(key: string, mark: ConcernMark): void {
  const leaving =
    getState().concernMarks.get(key) !== mark && getState().focusedFinding !== key
      ? [...document.querySelectorAll<HTMLElement>('#code [data-finding]')].find(
          (element) => element.dataset.finding === key,
        )
      : undefined;
  if (leaving) {
    // a fold its card kept open stays open: folding too, the code would jump
    const file = activeFile(getState());
    if (file) holdFoldAround(leaving, file.file);
    return growClosed(leaving, () => applyMark(key, mark));
  }
  applyMark(key, mark);
}

function applyMark(key: string, mark: ConcernMark): void {
  const marks = new Map(getState().concernMarks);
  const taken = marks.get(key) === mark;
  marks.delete(key);
  if (!taken) marks.set(key, mark); // re-insert: the oldest marks drop first
  update({ concernMarks: marks });
  void saveMark({ list: 'concerns', key, mark: taken ? null : mark });
}
