// Every key sprig has, as Help → Keyboard Shortcuts lists them (app/components/KeysDialog.tsx). The menu's
// accelerators (main/menu.ts) and the page's own keys are each in it: test/keys.test.ts holds them together.
// README's keys table says the same for readers who haven't opened the app.

export interface KeyEntry {
  action: string;
  /** As Kbd reads them ("⌘T"); more than one: any of them */
  keys: string[];
  /** When, in fainter words after it */
  hint?: string;
}

export const KEY_GROUPS: { label: string; keys: KeyEntry[] }[] = [
  {
    label: 'Tabs',
    keys: [
      { action: 'Open a repository', keys: ['⌘O'] },
      { action: 'New tab', keys: ['⌘T'] },
      { action: 'Close the tab', keys: ['⌘W'] },
      { action: 'Go to tab 1–8', keys: ['⌘1'], hint: '⌘2 … ⌘8' },
      { action: 'Go to the last tab', keys: ['⌘9'] },
    ],
  },
  {
    label: 'The repository',
    keys: [
      { action: 'Filter branches', keys: ['⌘F'] },
      { action: 'Fetch now', keys: ['⌘⇧F'] },
      { action: 'Show or hide the detail panel', keys: ['⌘I'] },
    ],
  },
  {
    label: 'The bar',
    keys: [
      { action: "Answer the bar's question", keys: ['⌘⏎'] },
      { action: 'Cancel it', keys: ['Esc'] },
      { action: 'Undo the last change', keys: ['⌘Z'], hint: 'while the bar offers it' },
    ],
  },
  {
    label: 'The app',
    keys: [{ action: 'Settings', keys: ['⌘,'] }],
  },
];
