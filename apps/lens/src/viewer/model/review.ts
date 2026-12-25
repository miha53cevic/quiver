// The agent's review in the Code view: its findings placed on their files' lines and marked in the tree,
// what the review panel shows, and where the review stands, which the header's button says.

import type { PreviewView, PseudocodeView, SequenceView, ReviewView } from '../../cli-app/review/view.ts';
import type { LensState, SignalId } from '../store.ts';
import { isTestFile, memo } from '../shared.ts';
import { type Finding, findingMark, findings, isConcern, type Marks, staleFindings, type Unit } from './signals.ts';
import { buildStalled, runGoing } from './status.ts';
import { activeFile } from './plans.ts';
import { fileNoteKinds, type NoteKindCount } from './notes.ts';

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

const placedFindings = memo((review: ReviewView | null): PlacedFinding[] => {
  if (!review) return [];
  return review.units.flatMap((unit) => [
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
  return splitFindings(placedFindings(state.data.review), state.hideTests, state.concernMarks);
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

/** One signal kind on a file, as the tree marks it: how many of the reader's notes and of the agent's open findings */
export interface FileMarkKind {
  kind: SignalId;
  notes: number;
  findings: number;
}

const MARK_ORDER: SignalId[] = ['bug', 'risk', 'question', 'breaks'];

const buildFileMarks = memo(
  (
    noteKinds: ReadonlyMap<string, readonly NoteKindCount[]>,
    open: PlacedFinding[],
  ): ReadonlyMap<string, readonly FileMarkKind[]> => {
    const byPath = new Map<string, Map<SignalId, FileMarkKind>>();
    const entry = (path: string, kind: SignalId) => {
      const kinds = byPath.get(path) ?? new Map<SignalId, FileMarkKind>();
      byPath.set(path, kinds);
      const counted = kinds.get(kind) ?? { kind, notes: 0, findings: 0 };
      kinds.set(kind, counted);
      return counted;
    };
    for (const [path, kinds] of noteKinds) for (const { kind, count } of kinds) entry(path, kind).notes += count;
    for (const placed of open) entry(placed.path, placed.finding.kind).findings++;
    return new Map(
      [...byPath].map(([path, kinds]) => [
        path,
        MARK_ORDER.flatMap((kind) => (kinds.has(kind) ? [kinds.get(kind)!] : [])),
      ]),
    );
  },
);

/** Each file's marks in the tree, by its path: the reader's notes and the agent's open findings, one icon per kind. */
export function fileMarkKinds(state: LensState): ReadonlyMap<string, readonly FileMarkKind[]> {
  return buildFileMarks(fileNoteKinds(state.notes), findingLists(state).open);
}

/**
 * Whether the agent has reviewed anything yet: an overview, or a unit lens didn't file itself. `prepare`
 * writes the import-only and formatting-only units' (empty) reviews before the agent starts.
 */
export function hasReview(review: ReviewView | null): boolean {
  if (!review) return false;
  return (
    review.overview !== null ||
    review.units.some((unit) => (unit.review || unit.stale) && !unit.importsOnly && !unit.formattingOnly)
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
  const review = state.data.review;
  if (!review || review.units.length === 0) return 'none';
  if (runGoing(state)) return 'running';
  if (state.agentRun?.error && !state.serverGone) return 'failed';
  if (state.reviewBuild && buildStalled(state.reviewBuild) && !state.serverGone) return 'stalled';
  if (hasReview(review)) return 'done';
  return review.checkout ? 'checkout' : 'unwritten';
}

/** The review panel is there: a review to show. It stays while a run writes a new one (its strip says so). */
export function panelShown(state: LensState): boolean {
  return hasReview(state.data.review);
}

/** The panel fills the editor: no file is open, or the reader maximized it. */
export function panelFills(state: LensState): boolean {
  return panelShown(state) && (activeFile(state) === null || state.panelMax);
}

/** Out of date: the overview or some finding was written for code that changed since */
export function reviewStale(state: LensState): boolean {
  const review = state.data.review;
  return !!review?.overview?.stale || !!review?.units.some((unit) => unit.stale);
}

/** One of the agent's drawings, as the Drawings tab lists them */
export type Drawing =
  | { id: string; kind: 'preview'; title: string; preview: PreviewView }
  | { id: string; kind: 'sequence'; title: string; sequence: SequenceView }
  | { id: string; kind: 'algorithm'; title: string; algorithm: PseudocodeView };

const buildDrawings = memo((review: ReviewView | null, previewsOn: boolean, pseudocodeOn: boolean): Drawing[] => {
  if (!review) return [];
  return [
    ...(previewsOn ? review.previews : []).map((preview): Drawing => ({
      id: 'preview:' + preview.title,
      kind: 'preview',
      title: preview.title,
      preview,
    })),
    ...(previewsOn ? review.sequences : []).map((sequence): Drawing => ({
      id: 'sequence:' + sequence.title,
      kind: 'sequence',
      title: sequence.title,
      sequence,
    })),
    ...(pseudocodeOn ? review.pseudocode : []).map((algorithm): Drawing => ({
      id: 'algorithm:' + algorithm.title,
      kind: 'algorithm',
      title: algorithm.title,
      algorithm,
    })),
  ];
});

/** The agent's drawings the reader has on: previews and sequences (Build previews), algorithms (pseudocode). */
export function reviewDrawings(state: LensState): Drawing[] {
  return buildDrawings(state.data.review, state.data.buildPreviews, state.data.pseudocode);
}

/** The drawing the Drawings tab shows: the reader's pick, or the first */
export function openDrawing(state: LensState): Drawing | null {
  const drawings = reviewDrawings(state);
  return drawings.find((drawing) => drawing.id === state.panelDrawing) ?? drawings[0] ?? null;
}

const NO_CITES: ReadonlySet<string> = new Set();

const buildCites = memo((drawing: Drawing | null, review: ReviewView | null, path: string | null) => {
  if (!drawing || !review || path === null || drawing.kind === 'preview') return NO_CITES;
  const steps = drawing.kind === 'sequence' ? drawing.sequence.steps : drawing.algorithm.rows;
  const labels = new Set<string>();
  for (const step of steps) {
    if (!step.unit || !step.line) continue;
    if (review.units.find((unit) => unit.id === step.unit)?.displayFile === path) labels.add(step.line);
  }
  return labels;
});

/** The lines of a file that the drawing open in the panel cites: the code marks them (`cited`). */
export function drawingCites(state: LensState, path: string | null): ReadonlySet<string> {
  const shown = panelShown(state) && !state.panelClosed && state.panelTab === 'drawings';
  return buildCites(shown ? openDrawing(state) : null, state.data.review, path);
}
