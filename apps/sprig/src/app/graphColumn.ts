// The graph's Graph column: where lanes and commits sit across it, and how wide it is. Lanes keep their spacing and
// are cut off at the column's edge; a commit whose lane is past it sits pinned just inside the edge, so narrowing the
// column gathers commits there, lane by lane, until all of them are in one column. It fits the lanes unless the
// reader dragged it (that tab only), and never leaves the messages less than MESSAGE_MIN. Pure: no DOM.

import { PANE_WIDTHS } from '../shared/contract.ts';

/** Lanes far enough apart that neighbouring commits' avatars don't touch */
export const LANE = 26;
export const PAD = 18;
/** What a row holds past the lanes and the message: Graph.tsx's date and sha columns (80px each) and its pr-3 */
const ROW_REST = 80 + 80 + 12;
/** The least the message column keeps, so a wide graph never pushes the row past the pane */
export const MESSAGE_MIN = 240;

export const laneX = (lane: number) => PAD + lane * LANE;

/** Where a commit's dot sits: on its lane, or pinned just inside the column's edge when its lane is past it */
export const dotX = (lane: number, width: number) => Math.max(PAD, Math.min(laneX(lane), width - PAD));

/** What `lanes` lanes need side by side */
export const naturalWidth = (lanes: number) => Math.max(72, PAD * 2 + (Math.max(1, lanes) - 1) * LANE);

/** The widest the column may be in a graph pane `pane` px wide (null: not measured yet, no limit) */
export const columnMax = (lanes: number, pane: number | null) =>
  Math.max(
    PANE_WIDTHS.graph.min,
    Math.min(naturalWidth(lanes), pane === null ? Infinity : pane - ROW_REST - MESSAGE_MIN),
  );

/** The column's width: as dragged (null: what the lanes need), within columnMax */
export const columnWidth = (lanes: number, dragged: number | null, pane: number | null) =>
  Math.max(PANE_WIDTHS.graph.min, Math.min(columnMax(lanes, pane), dragged ?? Infinity));

/**
 * Each lane's colour, by lane number mod 8, as the `--tone` its lines, dots, band and chips draw with. Whole class
 * strings, so Tailwind finds them.
 */
const LANE_TONES = [
  '[--tone:var(--primary)]',
  '[--tone:var(--ren)]',
  '[--tone:var(--breaks)]',
  '[--tone:var(--add)]',
  '[--tone:var(--mod)]',
  '[--tone:var(--question)]',
  '[--tone:var(--risk)]',
  '[--tone:var(--bug)]',
];
export const laneTone = (lane: number) => LANE_TONES[lane % LANE_TONES.length]!;
/** The same colour as a value, for a primitive that takes its tone as one (a chip's Tag) */
export const laneColor = (lane: number) => LANE_TONES[lane % LANE_TONES.length]!.slice('[--tone:'.length, -1);
