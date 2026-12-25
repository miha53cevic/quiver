// What moved on the server (the stamp poll), the newer review it brings, and jumping to a line.

import type { StampResponse } from '../../cli-app/api/contract.ts';
import { commit, getState, toggled, update } from '../store.ts';
import { flashRow } from '../shared.ts';
import { fileSpans } from '../rows.ts';
import { showsHunksOnly } from '../model/plans.ts';
import { revealIfTest, withTab } from './tabs.ts';
import { openFoldAround } from './folds.ts';
import { revealInTree } from './tree.ts';
import { isBusy, runGoing } from '../model/status.ts';
import type { Watcher } from '../../ui/poll.ts';
import { api, noteDone, reach, tracked } from './status.ts';
import { hasReview } from '../model/review.ts';
import { revealColumn } from './reveal.ts';

/** `branch`: another branch was checked out, and the summary is read under its key now. */
export async function loadSummary(why: 'new' | 'branch' = 'new'): Promise<void> {
  await tracked(
    { id: 'summary', label: 'Loading the new review…', failed: "Couldn't load the new review" },
    async () => {
      const summary = await api('GET /api/summary');
      // only once it's loaded: a failed load is tried again
      update((state) => ({ summaryDot: false, data: summary ? { ...state.data, summary } : state.data }));
      if (why === 'branch') noteDone('Another branch is checked out: the review is read for it');
      else noteDone(summary && summary.stamp === null ? 'The review was cleared' : 'New review loaded');
    },
  );
}

/**
 * What moved since this page's analysis, asked in one request: a summary the agent submitted
 * (it lands in summary.json), and the code itself (an edit, a `git add`, a new file).
 * The reader is told, and a newer review waits for them to show it; the first one shows at once.
 */
export async function checkStamp(): Promise<void> {
  try {
    // not a slow action: only whether the server is there goes to the status bar
    const response = await reach('/api/stamp');
    if (!response.ok) return;
    const stamp: StampResponse = await response.json();
    const { data, changedOnDisk, summaryBuild, summaryDot } = getState();
    // only what both sides know: a review without a fingerprint (a PR) claims nothing
    const changed = stamp.change !== null && data.changeStamp !== null && stamp.change !== data.changeStamp;
    if (changed !== changedOnDisk) update({ changedOnDisk: changed });
    const lsp = stamp.lsp ?? null;
    if (JSON.stringify(lsp) !== JSON.stringify(getState().lspStatus)) update({ lspStatus: lsp });
    const building = stamp.building ?? null;
    if (JSON.stringify(building) !== JSON.stringify(summaryBuild)) update({ summaryBuild: building });
    const agentRun = stamp.agentRun ?? null;
    if (JSON.stringify(agentRun) !== JSON.stringify(getState().agentRun)) update({ agentRun });
    const agentRuns = stamp.agentRuns ?? [];
    if (JSON.stringify(agentRuns) !== JSON.stringify(getState().agentRuns)) update({ agentRuns });
    // another branch checked out: its summary, and whether to check one out first, in either view
    // (nothing new is waiting, so no dot)
    if (data.summary && stamp.key && stamp.key !== data.summary.key) {
      await loadSummary('branch');
      return;
    }
    // null too: the summary was cleared, here or from another viewer of the same repository.
    // A run writes summary.json at every step (prepare, each submit): it's taken once the run is over,
    // at once when nothing is shown yet, else when the reader shows it ("Newer review ready")
    if (data.summary && stamp.summary !== data.summary.stamp && runGoing(getState()) === null) {
      // a cleared review goes at once too: there's nothing newer to wait for
      if (!hasReview(data.summary) || stamp.summary === null) await loadSummary();
      else if (!summaryDot) update({ summaryDot: true });
    }
  } catch {
    /* server gone — nothing to do */
  }
}

/** How often the page asks what moved. */
const STAMP_POLL_MS = 5000;

/**
 * The stamp is polled while the page is in sight (the loop is poll.ts), and not during a refresh, which takes it all anyway.
 * It goes on while the server is gone: it's the cheapest request there is, and the one that notices the server is back.
 */
export const stampWatcher: Watcher = {
  id: 'stamp',
  every: STAMP_POLL_MS,
  when: () => {
    const state = getState();
    // TypeScript's server: the status bar's notice is only as true as the last poll
    const watched = state.data.summary !== null || state.data.changeStamp !== null || state.data.typescriptLsp;
    return watched && !isBusy(state, 'refresh');
  },
  run: checkStamp,
};

/**
 * Show the target line in the code: expand a hidden stretch or a fold covering it,
 * scroll it centered, and flash it. With `at` (0-based characters of the line), the code also
 * scrolls sideways to them when they're out of sight.
 */
export function jumpToLine(
  fileIndex: number,
  line: number,
  pinOrigin?: boolean,
  at?: { column: number; length: number },
): void {
  commit((state) => {
    // Pin the preview tab being read before a find-usages jump replaces it,
    // so the target opens beside it and the reader can come back.
    const tabs =
      pinOrigin && fileIndex !== state.active
        ? state.tabs.map((tab) => (tab.index === state.active ? { ...tab, pinned: true } : tab))
        : state.tabs;
    const file = state.data.files[fileIndex];
    const gap = fileSpans(file, showsHunksOnly(state), state.expandedGaps).find(
      (span) => span.gap !== undefined && line >= span.start && line <= span.end,
    );
    return {
      ...revealIfTest(state, fileIndex),
      ...revealInTree(state, fileIndex),
      tabs: withTab(tabs, state.active, fileIndex),
      active: fileIndex,
      expandedGaps: gap ? toggled(state.expandedGaps, gap.gap!, true) : state.expandedGaps,
    };
  });
  const row = document.querySelector<HTMLElement>('#code .row[data-line="' + line + '"]');
  if (!row) return;
  landOn(row, getState().data.files[fileIndex].file, 'N' + line);
  if (at) revealColumn(row, at.column, at.length);
}

/**
 * A jump lands on a row ("N12" a line, "O5" a removed one): its fold opens, it scrolls into the
 * middle and flashes, and it stays marked (`landed`) so the eye can find it after the flash.
 */
export function landOn(row: HTMLElement, path: string, label: string, smooth?: boolean): void {
  openFoldAround(row, path);
  commit({ landed: { path, label } });
  flashRow(row, smooth);
}
