/// <reference lib="dom" />
// The sandbox's page, bundled and run in happy-dom: each primitive renders in the states the design system names
// (what lens's Settings → Sandbox test held before the sandbox moved here), and the frame's filter, theme, size and
// compare change the page and its URL.

import { beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { fireEvent } from '@testing-library/dom';
import { themeNamed } from '@quiver/theme';
import { join } from 'node:path';
import { bundlePage } from '@quiver/ui/bundle.ts';

/** The sandbox's page, bundled for happy-dom (the server never does: Bun's dev server bundles the HTML import) */
const PAGE = join(import.meta.dirname, '..', 'src', 'page', 'main.tsx');

let script = '';
beforeAll(async () => {
  script = (await bundlePage(PAGE)).script;
}, 30_000);

/** Lets React render. */
async function settle() {
  for (let round = 0; round < 3; round++) await new Promise((resolve) => setTimeout(resolve, 0));
}

function pageTest(name: string, url: string, run: () => Promise<void>) {
  test(name, async () => {
    GlobalRegistrator.register({ url: 'http://127.0.0.1:4646/' + url, width: 1400, height: 900 });
    try {
      document.body.innerHTML = '<div id="root"></div>';
      new Function(script)();
      await settle();
      await run();
    } finally {
      await GlobalRegistrator.unregister();
    }
  });
}

function $(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  assert.ok(element, 'no element matches ' + selector);
  return element;
}
const $$ = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const count = (selector: string) => $$(selector).length;
/** Picks a ui/Select's option by its value, as the reader does: the list opened, the option clicked */
async function pick(select: Element, value: string) {
  await click(select);
  const option = [...document.querySelectorAll<HTMLElement>('[data-open] [role="option"]')].find(
    (candidate) => candidate.dataset.value === value,
  );
  assert.ok(option, `no option ${value}`);
  // Base UI picks on the pointer's release, as a press drags onto an option and lets go there: a bare click picks none
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    const init = { bubbles: true, cancelable: true, button: 0 };
    option.dispatchEvent(
      type.startsWith('pointer')
        ? new PointerEvent(type, { ...init, pointerType: 'mouse' })
        : new MouseEvent(type, init),
    );
  }
  await settle();
}

async function click(element: Element) {
  fireEvent.click(element);
  await settle();
}

pageTest('each primitive renders, in the states the design system names', '', async () => {
  // Button: four variants by seven states, and the specimens beside the grid
  assert.equal(count('#g-button [data-part="grid-row"]'), 4);
  assert.equal(count('#g-button [data-part="grid-column"]'), 7);
  assert.equal(count('#g-button [data-part="state-grid"] [data-part="btn"]'), 28);
  assert.equal(count('#g-button [data-variant="primary"]'), 7);
  assert.equal(count('#g-button [data-part="btn"][data-size="xs"]'), 4, 'the size a card row uses');
  assert.equal(count('#g-button [data-part="btn"][aria-busy="true"]'), 4);
  assert.equal(count('#g-button [data-part="btn"][aria-pressed="true"]'), 4);
  assert.equal(count('#g-button [data-part="btn"]:disabled:not([aria-busy="true"])'), 4);
  assert.equal(
    count('#g-button [data-part="btn"][data-tip-key="r"][data-tip-side="end"]'),
    1,
    'a button with a key teaches it',
  );
  assert.equal(count('#g-button [data-part="btn"][data-tip-key="r"]:not([data-tip-side])'), 1, 'or from its start');
  assert.equal(count('#g-button [data-part="specimen"] figcaption'), 3, 'each specimen names its state');

  assert.equal(count('#g-icon-button [data-part="icon-btn"]'), 18, 'each size of the control heights');
  for (const size of ['md', 'sm', 'xs'])
    assert.equal(count(`#g-icon-button [data-part="icon-btn"][data-size="${size}"]`), 6, size);
  assert.equal(count('#g-icon-button [data-part="icon-btn"][aria-pressed="true"]'), 3);
  assert.equal(count('#g-icon-button [data-part="icon-btn"]:not([data-tip])'), 3, 'an icon that says itself');

  assert.equal(count('#g-segmented [data-part="seg"]'), 6);
  assert.equal(count('#g-segmented [data-part="seg"][data-size="sm"]'), 4, 'sm, the default');
  assert.equal(count('#g-segmented [data-part="seg"] button.px-0'), 2, 'icons: square items');
  assert.equal(count('#g-segmented [data-part="seg"][data-size="md"]'), 1, 'a row of its own');
  assert.equal(count('#g-segmented [data-size="lg"] [aria-pressed="true"]'), 1);
  assert.equal(count('#g-stepper [data-part="stepper"]'), 4);
  assert.equal(count('#g-stepper [data-part="stepper-home"][aria-label="Back to 100%"]'), 1, 'a value that resets');
  assert.equal(
    count('#g-stepper [data-part="stepper"] [data-part="icon-btn"][data-size="sm"]:disabled'),
    2,
    'a stepper at an end can only go back',
  );
  assert.equal(count('#g-switch [role="switch"]'), 5);
  assert.equal(count('#g-switch [role="switch"]:disabled'), 2);
  assert.equal(count('#g-chip [data-part="chip"]'), 4);
  assert.equal(count('#g-chip [data-part="chip"] .dot'), 2, 'a chip without a color has no dot');
  assert.equal(count('#g-choice [role="radiogroup"] [data-part="choice"] [data-part="choice-radio"]'), 5);
  assert.equal(count('#g-choice [role="group"] [data-part="choice"] [data-part="choice-checkbox"]'), 2);
  assert.equal(count('#g-choice [data-part="choice"][data-checked]'), 3, 'the picked radios and the ticked box');
  assert.equal(count('#g-choice [data-part="choice"][data-disabled] input:disabled'), 1);
  assert.equal(count('#g-choice [data-part="choice-list"]'), 3);
  assert.equal(count('#g-choice [data-part="checkbox"]'), 4, 'ticks inline');
  assert.equal(count('#g-choice [data-part="checkbox"][data-checked]'), 3);
  assert.equal(count('#g-choice [data-part="checkbox"][data-disabled] input:disabled'), 1);
  assert.equal(count('#g-choice [data-part="checkbox"][data-tip-key="⌘⏎"]'), 1, 'its key in its tooltip');

  assert.equal(count('#g-field [data-part="field"]'), 15);
  assert.equal(count('#g-field [data-part="field"] input:disabled'), 5);
  assert.equal(count('#g-field [data-part="field"][data-invalid]'), 3, 'what is typed won’t do');
  assert.equal(count('#g-field [data-part="field"] [data-part="kbd-combo"]'), 2, 'a key after the text');
  assert.equal(count('#g-field [data-part="field"] [data-part="checkbox"]'), 1, 'an option after the text');
  assert.equal(count('#g-chip-select [data-part="chip-select"]'), 3);
  assert.equal(count('#g-chip-select [aria-label^="Remove "]'), 3, 'each chip but the fixed one can go');
  assert.equal(count('#g-chip-select input[role="combobox"]'), 3);
  assert.equal(
    count('#g-field [data-size="md"] [data-part="icon-btn"][data-size="xs"]'),
    1,
    'a field with text offers to clear it',
  );
  assert.equal(count('#g-textarea textarea'), 6, 'empty, with text, disabled, grow, mono, bare');
  // what's typed or picked reads as text wherever the control sits: shadcn's inputs have no color of their own
  for (const control of $$(
    '#g-field [data-slot="input-group-control"], #g-textarea textarea, #g-chip-select input[role="combobox"], #g-select [data-part="select"]',
  ))
    assert.ok(control.className.includes('text-foreground'), control.outerHTML.slice(0, 80));
  assert.ok(!$$('#g-field [data-part="field"]').some((field) => field.className.includes('text-faint')));
  // a Banner's actions sit at its edge: shadcn's Alert keeps 72px for an action in its corner
  for (const banner of $$('#g-banner [data-part="banner"]:has([data-part="banner-actions"])'))
    assert.ok(banner.className.includes('has-data-[slot=alert-action]:pr-4'));
  assert.equal(count('#g-textarea textarea:disabled'), 1);
  assert.equal(count('#g-select [data-part="select"][role="combobox"]'), 5);
  assert.equal(count('#g-select [data-part="select"]:disabled'), 1);
  assert.equal(count('#g-select [data-part="select"][data-size="sm"]'), 1, 'one beside a small field');

  // the menus sit at the page's end, each named by its button
  const MENUS = '[data-menu-of^="sample-"], #sample-context';
  const THEME = '[data-menu-of="sample-theme-btn"]';
  assert.equal(count(`:is(${MENUS}):not(${THEME}) [role="menuitem"]`), 6, 'and the right-click one');
  assert.equal(count(`:is(${MENUS}) [role="menuitem"][aria-disabled="true"]`), 1);
  assert.equal(count(`:is(${MENUS}) [data-part="menu-switch"]`), 2);
  assert.ok(count(`:is(${MENUS}) [data-part="menu-item"]`) > 6, 'each item, the theme menu’s too');
  assert.ok(count(`:is(${MENUS}) [data-part="menu-section"]`) >= 2);
  assert.ok(count(`:is(${MENUS}) [data-part="menu-separator"]`) >= 1);
  assert.equal(count(`${THEME}[data-part="theme-menu"][role="menu"]`), 1, 'the theme menu’s panel names itself');
  assert.equal(count('#sample-theme-btn [data-part="swatch"]'), 1, 'the theme menu shows the theme on its button');
  assert.equal(count(`${THEME} [role="menuitemradio"] [data-part="swatch"]`), 4);
  assert.equal(count(`${THEME} [role="menuitemradio"][aria-checked="true"]`), 1);
  assert.equal(count('[data-menu-of="sample-mic"] [role="menuitemradio"][data-mic]'), 3, 'one of a few, picked here');
  assert.equal(count('[data-mic][aria-checked="true"] [data-part="menu-check"]'), 1, 'the tick on the picked one');
  assert.equal(count('[data-mic][aria-checked="false"] [data-part="menu-check"]'), 0);
  assert.equal(count(`${THEME} [data-part="menu-check"]`), 1, 'the theme it is given');

  assert.equal(count('#g-tag [data-part="tag"]'), 8);
  assert.equal(count('#g-tag button[data-part="tag"]'), 3, 'a tag that does something is a button');
  assert.equal(count('#g-tag [data-toned]'), 2);
  assert.equal(count('#g-tag [data-part="tag"][aria-pressed="true"]'), 2, 'pressed, plain and toned');
  assert.deepEqual(
    $$('#g-count [data-part="count"]').map((count) => count.textContent),
    ['3', '128', '3'],
  );
  assert.equal(count('#g-status [data-part="status-letter"]'), 10, "its own letters, and git's");
  assert.deepEqual(
    $$('#g-status [data-part="status-letter"]')
      .slice(5)
      .map((letter) => letter.textContent + letter.dataset.status),
    ['Uadded', 'Tmodified', 'Ddeleted', 'Crenamed', 'Xexcluded'],
    'a letter of git’s, the color still its status’s',
  );
  assert.equal(count('#g-kbd [data-part="kbd-combo"]'), 5);
  assert.equal(count('#g-kbd [data-part="kbd-combo"][data-size="sm"]'), 1, 'a keycap for a hint');
  assert.equal(count('#g-kbd [data-variant="primary"] [data-slot="kbd"]'), 2, 'keycaps on a primary button');
  assert.equal(count('#g-text-link p [data-part="text-link"]'), 3, 'a link inside a sentence');
  assert.equal(count('#g-text-link [data-part="text-link"]:disabled'), 1);
  assert.equal(count('#g-text-link [data-part="text-link"][data-quiet]'), 2, 'quiet: a title, a show all');
  assert.equal(count('#g-text-link [data-quiet] svg'), 0, 'with no icon');

  assert.equal(
    count('#g-tab [role="tablist"] [data-part="tab"]'),
    13,
    "the row, the editor's, the only one, the icon tabs, the app strip's",
  );
  assert.equal(count('#g-tab [data-part="tab"][data-active] [role="tab"][aria-selected="true"]'), 5);
  assert.equal($('#tab-icon-chat').getAttribute('aria-label'), 'Chat', 'an icon tab is named by its label');
  assert.equal($('#tab-icon-chat').dataset.tip, 'Chat', 'and its tooltip, with its key');
  assert.equal($('#tab-icon-chat').dataset.tipKey, 'c');
  assert.equal($('#tab-icon-decisions').getAttribute('aria-selected'), 'false');
  assert.equal(count('#g-tab [data-part="tab"]:has(#tab-icon-decisions) [data-part="tab-badge"]'), 1);
  assert.equal(count('#g-tab [data-part="tab"] [data-part="tab-close"]'), 10, 'all but the only tab');
  assert.equal(count('#g-window-tabs [data-part="window-tabs"]'), 3);
  assert.equal(count('#g-window-tabs [data-part="window-tabs"] [role="tablist"] [data-part="tab"]'), 9);
  assert.equal(
    count('#g-window-tabs [data-part="tab"][data-active]'),
    2,
    'one in front in each strip but the covered one',
  );
  assert.equal(count('#g-window-tabs [role="tablist"][data-hints] [data-part="kbd-combo"]'), 3, '⌘ held: 1, 2, 3');
  assert.equal(count('#g-window-tabs [data-part="tab"] [aria-label="Change the project"]'), 3);
  assert.equal(count('#g-recent-list [data-part="recent-open"]'), 5, 'two repositories, two worktrees, one more');
  assert.equal(count('#g-recent-list [data-part="recent-repo"]'), 1, 'only its worktree was opened: a heading');
  assert.equal(count('#g-recent-list [data-part="recent"][data-worktree]'), 2);
  assert.equal(count('#g-recent-list [data-part="recent-open"]:disabled'), 1, 'busy: nothing opens');
  assert.equal(count('#g-list-row [data-part="list-row"]'), 6, 'buttons, and rows that hold their own');
  assert.equal(count('#g-list-row [data-part="list-row"][data-selected]'), 2);
  assert.equal(count('#g-list-row button[data-part="list-row"]:disabled'), 1);
  assert.equal(count('#g-disclosure [data-part="disclosure"][aria-expanded="true"]'), 1);
  assert.equal(count('#g-disclosure [data-part="disclosure"]:disabled'), 1);
  assert.equal(count('#g-disclosure details[open] > summary[data-part="disclosure"] svg.caret'), 1, 'as markup too');

  assert.equal(count('[data-part="hover-card"]'), 0, 'a hover card waits for the pointer');
  fireEvent.pointerOver($('#g-hover-card [data-part="hover-target"]'));
  await settle();
  assert.equal(count('[data-part="hover-card"] pre'), 1, 'it says what the name is');
  fireEvent.pointerOut($('#g-hover-card [data-part="hover-target"]'));
  await settle();
  assert.equal(count('[data-part="hover-card"]'), 0, 'and goes with it');
  assert.equal(count('#g-tooltip [data-tip]'), 5);
  assert.equal(count('#g-tooltip [data-tip-cut]'), 2);

  assert.equal(count('#g-copy-command [data-part="copy-cmd"]'), 5);
  assert.equal(count('#g-copy-command [data-part="copy-cmd"][data-wrap]'), 1, 'a block that wraps its command');
  assert.equal(count('#g-copy-command [data-part="copied-label"]'), 2);
  assert.equal(count('#g-copy-command [data-part="copied-label"][data-copied]'), 1, 'one held at Copied');
  assert.equal(count('#g-progress [data-part="progress"]'), 4);
  assert.equal(count('#g-progress [data-part="spinner"].animate-spin'), 3);
  assert.equal(count('#g-progress .dot.pulse'), 1);
  // Progress: none, some, all, a tone out of a max; each a progressbar with its value
  assert.equal(count('#g-progress-bar [data-part="progress-bar"][role="progressbar"]'), 4);
  assert.deepEqual(
    $$('#g-progress-bar [role="progressbar"]').map((bar) => bar.getAttribute('aria-valuenow')),
    ['0', '40', '100', '3'],
  );
  assert.equal(count('#g-skeleton [data-part="skeleton"]'), 10);
  assert.equal(count('#g-skeleton [data-part="pending"]'), 1);
  assert.equal(count('#g-skeleton [data-round]'), 2);
  assert.equal(
    count('#g-skeleton [data-part="skeleton"][aria-hidden="true"]'),
    10,
    'a placeholder says nothing to a reader',
  );
  assert.equal(count('#g-skeleton .pending[aria-busy="true"] [data-part="skeleton"]'), 2);

  assert.equal(count('#g-status-bar [data-part="status-bar"]'), 8, 'one per kind, a narrow one, one with its own icon');
  assert.equal(count('#g-status-bar #status[data-kind="failed"] #status-action'), 0, 'the action sits beside it');
  assert.equal(count('#g-banner [data-part="banner"][role="alert"]'), 4, 'danger, risk, no actions, a long line');
  assert.equal(count('#g-banner [data-kind="message"]:not([role])'), 1, 'not an alert: a live region says it');
  assert.equal(count('#g-banner [data-kind="message"] [data-part="banner-title"]'), 0, 'no title');
  assert.ok($('#g-banner [data-kind="message"] [data-part="banner-text"]').className.includes('whitespace-pre-wrap'));
  // a line, a closer line, an icon, each ghost, an action, sm
  assert.equal(count('#g-empty [data-part="empty"]'), 9);
  assert.equal(count('#g-empty [data-part="ghost"]'), 5);
  assert.equal(count('#g-empty [data-part="empty"][data-size="sm"]'), 1);
  assert.equal(count('#g-empty [data-part="empty-title"]'), 6);
  // Card: md and sm, a header with an action, and flush ones that draw their own insides
  assert.equal(count('#g-card [data-part="card"]'), 4);
  assert.equal(count('#g-card [data-part="card"][data-size="sm"]'), 2);
  assert.equal(count('#g-card [data-part="card-header"]'), 2);
  assert.equal(count('#g-card [data-slot="card-action"] [data-part="btn"]'), 1);
  assert.equal(count('#g-card [data-part="card"] [data-part="list-row"][data-selected]'), 1);
  // Message: sent, with tags, queued, stale
  assert.equal(count('#g-message [data-part="message"]'), 4);
  assert.equal(count('#g-message [data-part="message"][data-queued]'), 1);
  assert.equal(count('#g-message [data-part="message"][data-stale]'), 1);
  assert.equal(count('#g-banner [data-kind="paused"] [data-part="banner-actions"] button'), 2);
  assert.equal(count('#g-banner [data-kind="gone"] [data-part="banner-actions"]'), 0, 'no actions, no room for them');
  assert.equal($('#g-banner [data-kind="paused"]').style.getPropertyValue('--tone'), 'var(--risk)');
  assert.ok($('#g-banner [data-kind="inset"]').className.includes('var(--card)'), 'inset: over the surface');
  assert.ok($('#g-banner [data-kind="paused"]').className.includes('var(--popover)'), 'over the page: the raised one');
  assert.equal($('#g-banner [data-kind="failed"] [data-part="banner-title"]').textContent, 'Not saved');
  assert.equal($$('#g-status-bar [data-part="status-notices"]')[0]!.children.length, 4);
  assert.equal(
    $$('#g-status-bar [data-part="status-notices"]')[0]!.querySelectorAll('[data-part="notice-warn"]').length,
    1,
    'a warning, a triangle',
  );
  assert.equal(count('#g-bars [data-part="header"] [data-part="brand"]'), 1);
  assert.equal(count('#g-bars [data-part="header"] [data-part="header-divider"]'), 1);
  assert.equal(count('#g-bars [data-part="header"] [data-part="swatch"]'), 2);
  assert.equal(count('#g-bars h1[data-part="brand"]'), 3, 'a heading for each app');
  assert.equal(count('#g-error-boundary [data-part="crash"][role="alert"] [data-part="copy-cmd"]'), 1, 'what broke');
  assert.equal(count('#g-error-boundary [data-part="crash"] [data-variant="primary"]'), 1, 'and a reload');

  assert.equal(count('#g-setting-row [data-part="setting"]'), 5);
  assert.equal(count('#g-setting-row [data-part="setting"][data-disabled]'), 1);
  assert.equal(
    count('#g-setting-row [data-part="setting"] label[for="sandbox-wrap"]'),
    1,
    'its label works its switch',
  );
  assert.equal(count('#g-setting-row #sandbox-size-hint'), 1);
  assert.equal(count('#g-setting-row h3.eyebrow'), 2, 'the pages’ titles');
  assert.equal(count('#g-setting-row [data-part="settings-nav"][role="tablist"] [role="tab"]'), 3);
  assert.equal(count('#g-setting-row [data-part="settings-tab"][aria-selected="true"]'), 1, 'the page shown');
  assert.equal(count('#g-setting-row [data-part="settings-nav-group"]'), 2);
  assert.equal(count('#g-key-list [data-part="key-group"]'), 3);
  assert.equal(count('#g-key-list [data-part="key-group"][data-here]'), 1, 'the group the reader is in');
  assert.equal(count('#g-key-list [data-part="key-row"]'), 9);
  assert.ok($('#g-key-list').textContent!.includes('⇧N'), 'a capital letter is shown with ⇧');
  assert.equal(count('#g-resizer [data-part="resizer"][role="separator"][tabindex="0"]'), 3);
  assert.equal(count('#g-resizer [data-part="resizer"][data-axis="y"][aria-orientation="horizontal"]'), 1);
  assert.equal(count('[data-part="lightbox"]'), 0, 'a lightbox is in the page only while open');
  assert.equal(count('#g-roll [data-part="ticker"]'), 1);
  assert.equal(count('#g-roll [data-part="roll"]'), 1);

  for (const id of ['g-type', 'g-space', 'g-radius', 'g-heights', 'g-color', 'g-tint', 'g-elevation', 'g-layers'])
    assert.ok(count(`#${id} [data-part="specimen"]`) > 0, id + ' draws its steps');
  assert.equal(count('#g-color [data-part="color-chip"]'), 30);
});

pageTest('the states can be tried: a field clears, a modal opens and closes, a boundary catches', '', async () => {
  const field = $('#g-field [data-size="md"]:has([data-part="icon-btn"])');
  await click(field.querySelector('[data-part="icon-btn"][data-size="xs"]')!);
  assert.equal(field.querySelector('input')!.value, '');
  assert.equal(field.querySelector('[data-part="icon-btn"][data-size="xs"]'), null, 'and its clear button goes');

  assert.equal(count('[data-part="sandbox-modal-sm"][data-open]'), 0);
  await click($$('#g-modal [data-part="btn"]')[0]!);
  assert.equal(count('[data-part="sandbox-modal-sm"][data-open]'), 1);
  assert.ok($('[data-part="sandbox-modal-sm"] [data-variant="primary"]').matches(':disabled'), 'nothing named yet');
  await click($('[data-part="sandbox-modal-sm"] [data-variant="ghost"]'));
  assert.equal(count('[data-part="sandbox-modal-sm"][data-open]'), 0);

  await click($$('#g-recent-list [data-part="recent-open"]')[1]!);
  assert.equal($('#g-recent-list [data-part="sandbox-opened"]').textContent, 'opened /Users/you/code/quiver-wt/plan');
  await click($('#g-recent-list [aria-label="Forget feat/plan"]'));
  assert.equal(count('#g-recent-list [data-part="recent"][data-worktree]'), 1, 'forgotten');

  await click($$('#g-clear-data [data-part="btn"]')[0]!);
  assert.equal(count('[data-part="clear"][data-open]'), 1);
  assert.ok($('#clear-confirm').matches(':disabled'), 'nothing ticked: nothing to clear');
  assert.ok($('#clear-notes').matches(':disabled'), 'nothing saved: nothing to tick');
  assert.equal(count('#clear-scope-summaries [aria-pressed]'), 2, 'two scopes, side by side');
  assert.equal(count('#clear-scope-timings'), 0, 'one scope: no pick');
  await click($('[data-part="choice"][data-kind="summaries"]'));
  assert.equal(count('[data-part="clear-warning"]'), 1);
  await click($('#clear-scope-summaries [data-value="all"]'));
  assert.ok($('[data-part="choice"][data-kind="summaries"]').hasAttribute('data-checked'), 'a scope leaves the tick');
  assert.deepEqual(
    $$('[data-part="clear-gone"] li').map((item) => item.textContent),
    ['.app/summary/'],
  );
  assert.ok(!$('#clear-confirm').matches(':disabled'));
  await click($('[data-part="clear-cancel"]'));
  assert.equal(count('[data-part="clear"][data-open]'), 0);
  await click($$('#g-clear-data [data-part="btn"]')[1]!);
  assert.equal(
    count('[data-part="clear"] [data-part="choice"][data-checked]'),
    0,
    'each opening starts with nothing ticked',
  );
  await click($('[data-part="choice"][data-kind="timings"]'));
  assert.ok($('#clear-confirm').matches(':disabled'), 'busy: Clear waits');
  await click($('[data-part="clear-cancel"]'));

  await click($$('#g-modal [data-part="btn"]')[2]!);
  assert.equal(count('[data-part="sandbox-modal-lg"][data-open]'), 1);
  assert.equal(count('[data-part="sandbox-modal-lg"] [data-part="modal-foot"]'), 0, 'no footer');
  assert.equal(document.activeElement, $('[data-part="sandbox-modal-lg"] [data-part="modal-head"] input'), 'its bar');
  await click($('[data-part="sandbox-modal-lg"] [data-part="modal-close"]'));
  assert.equal(count('[data-part="sandbox-modal-lg"][data-open]'), 0, 'the ✕ closes it');

  const quiet = console.error;
  console.error = () => {}; // React reports the error the boundary catches
  try {
    await click($('#g-error-boundary [data-variant="danger"]'));
  } finally {
    console.error = quiet;
  }
  assert.equal(count('#g-error-boundary [data-part="boundary-sample"] [data-part="crash"]'), 1);
  await click($$('#g-error-boundary [data-part="btn"]').find((button) => button.textContent === 'Put it back')!);
  assert.equal(count('#g-error-boundary [data-part="boundary-sample"] [data-part="crash"]'), 0);

  await click($('#g-menu [data-part="context-target"]'));
  fireEvent.contextMenu($('#g-menu [data-part="context-target"]'));
  await settle();
  assert.equal($('#sample-context').dataset.open, '', 'a right-click opens it');
  await click($$('#sample-context [role="menuitem"]').find((item) => item.textContent === 'Copy')!);
  assert.equal($('#g-menu [data-part="context-target"]').textContent, 'Picked: Copy');
  // the page cleared its point as the menu closed: it still closes there, not lined up as under a button
  assert.equal($('#sample-context').dataset.align, 'start', 'a closing right-click menu stays at its point');

  await click($('[data-mic="airpods"]'));
  assert.equal($('[data-mic="airpods"]').getAttribute('aria-checked'), 'true', 'a pick moves the tick');
  assert.equal($('[data-mic="default"]').getAttribute('aria-checked'), 'false');

  await click($('#tab-icon-decisions'));
  assert.equal($('#tab-icon-decisions').getAttribute('aria-selected'), 'true', 'an icon tab comes in front');
  assert.equal($('#tab-icon-chat').getAttribute('aria-selected'), 'false');
});

pageTest('the new primitives can be tried: a resizer, a lightbox, a count, a reset', '', async () => {
  const panel = $('#sandbox-panel-before');
  const edge = $('#sandbox-resizer-before');
  fireEvent.keyDown(edge, { key: 'ArrowRight' });
  await settle();
  assert.equal(panel.style.width, '200px', '→ moves the edge away from its panel: wider');
  fireEvent.keyDown(edge, { key: 'Home' });
  await settle();
  assert.equal(panel.style.width, '320px', 'Home: the widest');
  fireEvent.doubleClick(edge);
  await settle();
  assert.equal(panel.style.width, '180px', 'a double-click: the first width');
  const after = $('#sandbox-panel-after');
  fireEvent.keyDown($('#sandbox-resizer-after'), { key: 'ArrowRight' });
  await settle();
  assert.equal(after.style.width, '180px', 'the panel after the handle narrows as its edge moves toward it');
  const below = $('#sandbox-panel-below');
  fireEvent.keyDown($('#sandbox-resizer-below'), { key: 'ArrowUp' });
  await settle();
  assert.equal(below.style.height, '120px', 'across: ↑ moves the edge away from the panel below, which grows');
  fireEvent.keyDown($('#sandbox-resizer-below'), { key: 'End' });
  await settle();
  assert.equal(below.style.height, '60px', 'End: the lowest');

  await click($('#g-lightbox [data-part="lightbox-open"]'));
  assert.ok($('[data-part="lightbox"]').hasAttribute('data-open'));
  assert.ok($('[data-part="lightbox"] img').getAttribute('src')!.startsWith('data:image/svg+xml'));
  await click($('[data-part="lightbox-close"]'));
  assert.equal(count('[data-part="lightbox"][data-open]'), 0);

  const roll = $('#g-roll [data-part="roll-sample"]');
  await click([...document.querySelectorAll<HTMLElement>('#g-roll button')].find((b) => b.textContent === 'More')!);
  assert.equal(roll.textContent, '4');

  const home = $('#g-stepper [data-part="stepper-home"]');
  assert.equal(home.textContent, '110%');
  await click(home);
  assert.equal(home.textContent, '100%');
});

pageTest('the frame: the filter narrows the sections and the list', '', async () => {
  const all = count('[data-section]');
  assert.ok(all >= 36);
  assert.equal(count('[data-part="section-list"] [data-part="list-row"]'), all);
  assert.equal(count('[data-part="section-list"] [data-selected]'), 1, 'the first section, to begin with');

  fireEvent.change($('#filter input'), { target: { value: 'swatch' } });
  await settle();
  assert.deepEqual(
    $$('[data-section]').map((section) => section.id),
    ['g-bars'],
  );
  assert.equal(count('[data-part="section-list"] [data-part="list-row"]'), 1);

  fireEvent.change($('#filter input'), { target: { value: 'nothing like it' } });
  await settle();
  assert.equal(count('[data-section]'), 0);
  assert.match($('[data-part="sections"]').textContent!, /No section shows “nothing like it”/);

  await click($('#filter [data-part="icon-btn"]'));
  assert.equal(count('[data-section]'), all);

  await click($('[data-part="section-list"] [data-target="g-modal"]'));
  assert.equal(location.hash, '#g-modal');
  assert.equal($('[data-part="section-list"] [data-selected]').dataset.target, 'g-modal');
});

pageTest('the frame: theme, UI size and compare are painted and kept in the URL', '?theme=github-light', async () => {
  const root = document.documentElement;
  assert.equal(root.dataset.appearance, 'light', 'the URL named it');
  assert.equal(root.style.getPropertyValue('--code-bg'), themeNamed('github-light').bg);

  await click($('[data-menu-of="theme-btn"] [id="theme-monokai"]'));
  assert.equal(root.dataset.appearance, 'dark');
  assert.equal(location.search, '?theme=monokai');

  await click($('#zoom [aria-label="Larger"]'));
  assert.equal(root.style.getPropertyValue('--ui-zoom'), '1.1');
  assert.equal(location.search, '?theme=monokai&zoom=110');
  await click($('#zoom [aria-label="Smaller"]'));
  assert.equal(root.style.getPropertyValue('--ui-zoom'), '', 'none at 100%');

  // happy-dom loads no frame's page, and says so as an error
  const quiet = console.error;
  console.error = () => {};
  try {
    await pick($('#compare'), 'github-light');
  } finally {
    console.error = quiet;
  }
  assert.equal(location.search, '?theme=monokai&compare=github-light');
  assert.equal(count('[data-part="sections"]'), 0, 'the frames take its place');
  assert.deepEqual(
    $$('[data-part="compare"] iframe').map((frame) => frame.getAttribute('src')),
    ['/?theme=monokai&bare', '/?theme=github-light&bare'],
  );
});

pageTest('a compare frame is the sections alone', '?theme=monokai&bare', async () => {
  assert.equal(count('[data-part="header"]'), count('#g-bars [data-part="header"]'), 'no top bar but the specimen');
  assert.equal(count('[data-part="section-list"]'), 0);
  assert.ok(count('[data-section]') >= 36);
});
