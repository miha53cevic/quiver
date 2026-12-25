/** One row of the ? help: what it does, then its keys (each a keycap combo). A new key goes here and in keys.ts. */
export interface KeyHelp {
  action: string;
  keys: string[];
  /** A few words after the action, fainter */
  hint?: string;
  /** What it does instead while the Editor layout is offered (Settings → Experimental) */
  withEditor?: { action: string; hint?: string };
  /** Works only on a diff: tagged "diff" */
  diff?: boolean;
}

export interface KeyGroup {
  id: string;
  label: string;
  /** Every key in it works only on a diff: the group is tagged once, not each row */
  diff?: boolean;
  keys: KeyHelp[];
}

/** The ? help's groups, moving through the files first. */
export const KEY_GROUPS: KeyGroup[] = [
  {
    id: 'code',
    label: 'Files',
    keys: [
      { action: 'Next / previous file', keys: ['j', 'k'] },
      { action: 'Close tab', keys: ['w'] },
      { action: 'Keep the preview tab', keys: ['o'] },
      { action: 'Mark viewed', keys: ['m'] },
      { action: 'Filter files', keys: ['/'] },
    ],
  },
  {
    id: 'find',
    label: 'Find',
    keys: [
      { action: 'Search in files', keys: ['⌘P', 'Ctrl P'] },
      { action: 'Go to file', keys: ['⌘⇧P', 'Ctrl ⇧P'] },
      { action: 'Find usages', keys: ['⌥ click'], hint: 'of the clicked name' },
      {
        action: 'Go to definition',
        keys: ['⌘ click', 'Ctrl click'],
        hint: 'once Types and definitions is on in Settings',
      },
      { action: 'Next note', keys: ['N'], hint: 'on into the next file' },
    ],
  },
  {
    id: 'views',
    label: 'Views & panels',
    keys: [
      { action: 'Sidebar', keys: ['s'] },
      { action: 'Review panel', keys: ['p'], hint: "the agent's review, open or folded" },
      { action: 'Ask rail', keys: ['\\'] },
    ],
  },
  {
    id: 'code-display',
    label: 'Code display',
    keys: [
      { action: 'Expand all folds', keys: ['e'], hint: 'of the open file' },
      { action: 'Collapse all folds', keys: ['c'] },
      { action: 'Hide tests', keys: ['t'] },
    ],
  },
  {
    id: 'diff-display',
    label: 'Diff display',
    diff: true,
    keys: [
      { action: 'Hunks only', keys: ['h'] },
      {
        action: 'Removed lines',
        keys: ['x'],
        withEditor: { action: 'Removed lines', hint: 'in Editor, every change' },
      },
      { action: 'Word diff', keys: ['d'] },
      { action: 'Ignore whitespace', keys: ['i'] },
      { action: 'Wrap lines', keys: ['z'] },
      {
        action: 'Side by side',
        keys: ['l'],
        withEditor: { action: 'Next layout', hint: 'side by side, unified, Editor' },
      },
    ],
  },
  {
    id: 'actions',
    label: 'Actions',
    keys: [
      { action: 'Ask your agent', keys: ['a'], hint: 'about the file and your selection' },
      { action: 'Open in editor', keys: ['E'], hint: 'once one is picked in Settings' },
      { action: 'Refresh', keys: ['r'] },
      { action: 'Settings', keys: [','] },
      { action: 'Shortcuts', keys: ['?'] },
      { action: 'Close · clear', keys: ['Esc'], hint: 'a dialog, the filter, the Ask input' },
    ],
  },
];
