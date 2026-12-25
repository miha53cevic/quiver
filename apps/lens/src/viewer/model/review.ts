// The agent's review in the Code view: its findings placed on their files' lines, what the review
// panel shows, and where the review stands, which the header's button says.

import type { PreviewView, PseudocodeView, SequenceView, SummaryView } from '../../cli-app/summary/view.ts';
import type { LensState } from '../store.ts';
import { isTestFile, memo } from '../shared.ts';
import { type Finding, findingMark, findings, isConcern, type Marks, staleFindings, type Unit } from './signals.ts';
import { buildStalled, runGoing } from './status.ts';
import { activeFile } from './plans.ts';

export interface PlacedFinding {
  finding: Finding;
  unit: Unit;
  /** Its file, as the tree names it */
  path: string;
  /** The row its card sits under ("N12", "O5"): its concern's line, or its unit's first line for a break */
  label: string;
  /** Written for code that changed since: shown dimmed */
  stale: boolean;
}

/** A break's row: the unit's first changed line, else its first removed one, else its first line. */
function breakLabel(unit: Unit): string {
  if (unit.changedLines.length > 0) return 'N' + unit.changedLines[0];
  if (unit.removals.length > 0) return 'O' + unit.removals[0].oldStart;
  return 'N' + (unit.ranges[0]?.start ?? unit.anchor.n);
}

const placedFindings = memo((summary: SummaryView | null): PlacedFinding[] => {
  if (!summary) return [];
  return summary.units.flatMap((unit) => [
    ...findings(unit).map((finding) => ({
      finding,
      unit,
      path: unit.displayFile,
      label: isConcern(finding) ? finding.concern.line : breakLabel(unit),
      stale: false,
    })),
    ...staleFindings(unit).map((finding) => ({
      finding,
      unit,
      path: unit.displayFile,
      label: isConcern(finding) ? finding.concern.line : breakLabel(unit),
      stale: true,
    })),
  ]);
});

export interface FindingLists {
  /** The ones the reader hasn't dismissed, in the diff's order */
  open: PlacedFinding[];
  dismissed: PlacedFinding[];
}

const splitFindings = memo((all: PlacedFinding[], hideTests: boolean, marks: Marks): FindingLists => {
  // hide tests: a test file's findings go with it, as the tree's
  const shown = hideTests ? all.filter((placed) => !isTestFile(placed.path)) : all;
  const isDismissed = (placed: PlacedFinding) => findingMark(marks, placed.finding) === 'dismissed';
  return { open: shown.filter((placed) => !isDismissed(placed)), dismissed: shown.filter(isDismissed) };
});

export function findingLists(state: LensState): FindingLists {
  return splitFindings(placedFindings(state.data.summary), state.hideTests, state.concernMarks);
}

const ofFile = memo((lists: FindingLists, path: string | null): PlacedFinding[] =>
  path === null ? [] : [...lists.open, ...lists.dismissed].filter((placed) => placed.path === path),
);

/** A file's findings, dismissed ones too: a dismissed one shows its card while it's the focused one. */
export function fileFindings(state: LensState, path: string | null): PlacedFinding[] {
  return ofFile(findingLists(state), path);
}

/** A finding by its key, among those shown */
export function placedFinding(state: LensState, key: string | null): PlacedFinding | null {
  if (key === null) return null;
  const { open, dismissed } = findingLists(state);
  return (
    open.find((placed) => placed.finding.key === key) ?? dismissed.find((placed) => placed.finding.key === key) ?? null
  );
}

/**
 * Whether the agent has reviewed anything yet: an overview, or a unit lens didn't file itself. `prepare`
 * writes the import-only and formatting-only units' (empty) reviews before the agent starts.
 */
export function hasReview(summary: SummaryView | null): boolean {
  if (!summary) return false;
  return (
    summary.overview !== null ||
    summary.units.some((unit) => (unit.summary || unit.stale) && !unit.importsOnly && !unit.formattingOnly)
  );
}

/**
 * Where the review stands, as the header's button says it:
 * - none: nothing for an agent to review (only deleted or binary files…): no button
 * - unwritten: no review yet; lens's agent writes it, or the reader's own does
 * - checkout: none yet, and this diff's branch must be checked out first
 * - running / stalled: a run goes on, or wrote nothing for a long time
 * - failed: lens's own run failed or was stopped
 * - done: a review to open
 */
export type ReviewPhase = 'none' | 'unwritten' | 'checkout' | 'running' | 'stalled' | 'failed' | 'done';

export function reviewPhase(state: LensState): ReviewPhase {
  const summary = state.data.summary;
  if (!summary || summary.units.length === 0) return 'none';
  if (runGoing(state)) return 'running';
  if (state.agentRun?.error && !state.serverGone) return 'failed';
  if (state.summaryBuild && buildStalled(state.summaryBuild) && !state.serverGone) return 'stalled';
  if (hasReview(summary)) return 'done';
  return summary.checkout ? 'checkout' : 'unwritten';
}

/** The review panel is there: a review to show, and no run writing a new one. */
export function panelShown(state: LensState): boolean {
  return hasReview(state.data.summary) && reviewPhase(state) !== 'running';
}

/** The panel fills the editor: no file is open, or the reader maximized it. */
export function panelFills(state: LensState): boolean {
  return panelShown(state) && (activeFile(state) === null || state.panelMax);
}

/** Out of date: the overview or some finding was written for code that changed since */
export function reviewStale(state: LensState): boolean {
  const summary = state.data.summary;
  return !!summary?.overview?.stale || !!summary?.units.some((unit) => unit.stale);
}

/** One of the agent's drawings, as the Drawings tab lists them */
export type Drawing =
  | { id: string; kind: 'preview'; title: string; preview: PreviewView }
  | { id: string; kind: 'sequence'; title: string; sequence: SequenceView }
  | { id: string; kind: 'algorithm'; title: string; algorithm: PseudocodeView };

const buildDrawings = memo((summary: SummaryView | null, previewsOn: boolean, pseudocodeOn: boolean): Drawing[] => {
  if (!summary) return [];
  return [
    ...(previewsOn ? summary.previews : []).map((preview): Drawing => ({
      id: 'preview:' + preview.title,
      kind: 'preview',
      title: preview.title,
      preview,
    })),
    ...(previewsOn ? summary.sequences : []).map((sequence): Drawing => ({
      id: 'sequence:' + sequence.title,
      kind: 'sequence',
      title: sequence.title,
      sequence,
    })),
    ...(pseudocodeOn ? summary.pseudocode : []).map((algorithm): Drawing => ({
      id: 'algorithm:' + algorithm.flow,
      kind: 'algorithm',
      title: algorithm.flow,
      algorithm,
    })),
  ];
});

/** The agent's drawings the reader has on: previews and sequences (Build previews), algorithms (pseudocode). */
export function reviewDrawings(state: LensState): Drawing[] {
  return buildDrawings(state.data.summary, state.data.buildPreviews, state.data.pseudocode);
}

/** The drawing the Drawings tab shows: the reader's pick, or the first */
export function openDrawing(state: LensState): Drawing | null {
  const drawings = reviewDrawings(state);
  return drawings.find((drawing) => drawing.id === state.panelDrawing) ?? drawings[0] ?? null;
}

const NO_CITES: ReadonlySet<string> = new Set();

const buildCites = memo((drawing: Drawing | null, summary: SummaryView | null, path: string | null) => {
  if (!drawing || !summary || path === null || drawing.kind === 'preview') return NO_CITES;
  const steps = drawing.kind === 'sequence' ? drawing.sequence.steps : drawing.algorithm.rows;
  const labels = new Set<string>();
  for (const step of steps) {
    if (!step.unit || !step.line) continue;
    if (summary.units.find((unit) => unit.id === step.unit)?.displayFile === path) labels.add(step.line);
  }
  return labels;
});

/** The lines of a file that the drawing open in the panel cites: the code marks them (`cited`). */
export function drawingCites(state: LensState, path: string | null): ReadonlySet<string> {
  const shown = panelShown(state) && !state.panelClosed && state.panelTab === 'drawings';
  return buildCites(shown ? openDrawing(state) : null, state.data.summary, path);
}
