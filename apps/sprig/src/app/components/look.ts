// The screens' class strings that more than one component draws: the toolbar's strip, the panes, a list's rows.
// Sprig's own look, in utilities; what's clicked or read as a label is @quiver/ui's.

/** The toolbar under the tabs, and the Opening screen's stand-in for it */
export const TOOLBAR = 'flex h-[44px] flex-none items-center gap-2 border-b border-border bg-card px-3';

/** The panes' row; a pane sliding in sits past the window's edge for a moment, so it's cut off, not scrolled to */
export const BODY = 'flex min-h-0 flex-1 overflow-x-clip';

/** The sidebar's and the detail's column (the graph takes the rest) */
export const PANE = 'relative flex min-h-0 min-w-0 flex-none flex-col bg-card';

/** What scrolls inside a pane */
export const SCROLL = 'min-h-0 flex-1 overflow-y-auto';

/** A row of a list (the sidebar's, a detail's files and commits), for @quiver/ui's listRow: names in the text's color */
export const ROW =
  'mx-2 flex h-7 items-center gap-2 overflow-hidden px-2 text-xs whitespace-nowrap text-foreground select-none';

/** A row's count or age at its end */
export const ROW_META = 'flex-none text-xs font-semibold text-muted-foreground tabular-nums';

/** A name that takes the row's room and is cut off */
export const ROW_NAME = 'min-w-0 flex-1 truncate';
