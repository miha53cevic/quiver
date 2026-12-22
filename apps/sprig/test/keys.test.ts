// One list of keys: Help → Keyboard Shortcuts (shared/keys.ts) names every accelerator the menu has and every
// key the page handles itself, and nothing else.

import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KEY_GROUPS } from '../src/shared/keys.ts';

const SRC = join(import.meta.dir, '..', 'src');
const listed = KEY_GROUPS.flatMap((group) => group.keys.flatMap((entry) => entry.keys));

/** An Electron accelerator as Kbd reads it: Cmd+Shift+F → ⌘⇧F */
const asKbd = (accelerator: string) =>
  accelerator
    .split('+')
    .map((part) => ({ Cmd: '⌘', CmdOrCtrl: '⌘', Shift: '⇧', Alt: '⌥', Enter: '⏎' })[part] ?? part)
    .join('');

/** What the page handles itself: App.tsx's tab keys and ⌘Z, the bar's answer and cancel (Bar.tsx) */
const PAGE_KEYS = ['⌘1', '⌘9', '⌘Z', '⌘⏎', 'Esc'];

test("every menu accelerator is in Help's list", () => {
  const menu = readFileSync(join(SRC, 'main', 'menu.ts'), 'utf8');
  const accelerators = [...menu.matchAll(/accelerator: '([^']+)'/g)].map((match) => asKbd(match[1]!));
  expect(accelerators.length).toBeGreaterThan(5);
  expect(accelerators.filter((key) => !listed.includes(key))).toEqual([]);
  expect(listed.filter((key) => !accelerators.includes(key) && !PAGE_KEYS.includes(key))).toEqual([]);
});

test("the page's own keys are where the list says", () => {
  const app = readFileSync(join(SRC, 'app', 'components', 'App.tsx'), 'utf8');
  const bar = readFileSync(join(SRC, 'app', 'components', 'Bar.tsx'), 'utf8');
  expect(app).toContain('/^[1-9]$/.test(event.key)');
  expect(app).toContain("event.key.toLowerCase() === 'z'");
  expect(bar).toContain("event.key === 'Escape'");
  expect(bar).toContain("event.key === 'Enter' && event.metaKey");
  for (const key of PAGE_KEYS) expect(listed).toContain(key);
});

test('Help in the menu opens the list', () => {
  const menu = readFileSync(join(SRC, 'main', 'menu.ts'), 'utf8');
  expect(menu).toMatch(/role: 'help'.*label: 'Keyboard Shortcuts'.*core\.command\('keys'\)/s);
});
