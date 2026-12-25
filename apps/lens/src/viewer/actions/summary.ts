// The agent's review: running it, the review panel (its tab, dock, size, closed or maximized), the
// reader's verdicts, and the jumps from a finding or a drawing to its line in the code.

import { commit, type ConcernMark, getState, type PanelDock, type PanelTab, update } from '../store.ts';
import { type PlacedFinding, panelShown, reviewPhase } from '../model/review.ts';
import { unitById } from '../model/signals.ts';
import { jumpToLine, landOn, loadSummary, stampWatcher } from './views.ts';
import { openRemovedRow } from './folds.ts';
import { openFile } from './tabs.ts';
import { saveMark } from './marks.ts';
import { api, tracked } from './status.ts';
import { check } from '../../ui/poll.ts';

/** The picked agent starts writing the review; the stamp poll follows the run from there. */
export function runAgentSummary(): Promise<boolean> {
  return tracked(
    { id: 'agent-summary', label: 'Starting the agent…', failed: "Couldn't start the agent" },
    async () => {
      await api('POST /api/agent/summary');
      update({ agentRun: { running: true, error: null } });
      void check(stampWatcher.id);
    },
  );
}

/**
 * A worktree with the review's end checked out (the summary's `checkout`), made by lens or found: the
 * review can be written there. The desktop app opens the review in it, in a tab of its own.
 */
export function reviewInWorktree(): Promise<boolean> {
  return tracked({ id: 'worktree', label: 'Making the worktree…', failed: "Couldn't make the worktree" }, async () => {
    const { summary } = await api('POST /api/worktree');
    update((state) => ({ data: { ...state.data, summary } }));
  });
}

/** The panel folds to its tab row, or opens again (p, its ✕, the header's Review). */
export function togglePanel(): void {
  if (!panelShown(getState())) return;
  update((state) => ({ panelClosed: !state.panelClosed, panelMax: false }));
}

export function showPanelTab(panelTab: PanelTab): void {
  update({ panelTab, panelClosed: false });
}

export function togglePanelMax(): void {
  update((state) => ({ panelMax: !state.panelMax, panelClosed: false }));
}

export function setPanelDock(panelDock: PanelDock): void {
  update({ panelDock, panelMax: false });
}

export function setPanelSize(size: number): void {
  update((state) => ({ panelSize: { ...state.panelSize, [state.panelDock]: size } }));
}

export function showDrawing(id: string): void {
  update({ panelDrawing: id });
}

/**
 * What the status bar's review notices open: the review, once there is one (a newer one waiting is
 * loaded first), else the header's dropdown, which says what to do.
 */
export function openReview(): void {
  const state = getState();
  if (reviewPhase(state) === 'done' && panelShown(state)) {
    update({ panelClosed: false });
    if (state.summaryDot) void loadSummary();
    return;
  }
  document.getElementById('review-more')?.click();
}

/** The newer review that waits on the server takes the place of the one shown (the panel's strip). */
export function showNewerReview(): void {
  void loadSummary();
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

/** A finding from the panel: its line in the code, its card ringed (and shown, for a dismissed one). */
export function openFinding(placed: PlacedFinding): void {
  update({ focusedFinding: placed.finding.key });
  jumpToLabel(placed.path, placed.label);
}

/** A drawing's step: the line it cites in its unit, or the unit's first line when it cites none. */
export function openCite(unitId: string, label: string | null): void {
  const unit = unitById(getState().data.summary, unitId);
  if (!unit) return;
  const first = unit.changedLines[0] ?? unit.ranges[0]?.start;
  const line = label ?? (first !== undefined ? 'N' + first : null);
  if (line) jumpToLabel(unit.displayFile, line);
}

// The agent's findings are suspicions; the reader decides: "real" or "dismissed", kept for the
// review by the server. The same mark again takes it back. `key` is the finding's (`findings` in
// model/signals.ts).
export function setMark(key: string, mark: ConcernMark): void {
  const marks = new Map(getState().concernMarks);
  const taken = marks.get(key) === mark;
  marks.delete(key);
  if (!taken) marks.set(key, mark); // re-insert: the oldest marks drop first
  update({ concernMarks: marks });
  void saveMark({ list: 'concerns', key, mark: taken ? null : mark });
}
