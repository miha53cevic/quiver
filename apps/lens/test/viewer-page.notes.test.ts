/// <reference types="bun" />
// The viewer page: the reader's notes, and the code's right-click menu.
// The harness is test/fixtures/viewerPage.ts.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { fireEvent } from '@testing-library/dom';
import type { ReaderNote } from '../src/cli-app/notes/store.ts';
import {
  close,
  settle,
  key,
  click,
  type,
  $,
  $$,
  pageTest,
  selectRows,
  ticks,
  status,
  LINE_10,
  rightClick,
  storedNote,
  openWithNotes,
  usePage,
  payload,
} from './fixtures/viewerPage.ts';

usePage();

pageTest(
  'a right-click on a line selects it and opens the code menu; Add a note writes one under it',
  async (page) => {
    const line = (n: number) => $('#code .row[data-line="' + n + '"]');
    await rightClick(line(10));
    assert.ok(line(10).classList.contains('ask-sel'), 'the line under the pointer is the selection now');
    assert.deepEqual(
      $$('#code-menu [role="menuitem"] > span:first-of-type').map((label) => label.textContent),
      ['Ask about these lines', 'Add a note', 'Copy lines', 'Copy file:line'],
    );

    // drawn while the menu is open or fading, the composer would show through it
    let menuWhenDrawn: string | null = null;
    const watcher = new MutationObserver(() => {
      if (menuWhenDrawn === null && document.getElementById('note-composer'))
        menuWhenDrawn = $('#code-menu').parentElement!.hidden ? 'gone' : 'showing';
    });
    watcher.observe(document.body, { subtree: true, childList: true, attributes: true });
    await click($('#code-menu-note'));
    watcher.disconnect();
    assert.equal(menuWhenDrawn, 'gone', 'the composer opens once the menu is gone');
    assert.equal(document.activeElement, $('#note-input'), 'the composer takes the keys');
    assert.equal($('#note-composer [data-part="rn-meta"]').textContent, 'orders.ts:10');
    assert.ok(!line(10).classList.contains('ask-sel'), 'the noted lines are no longer the Ask selection');
    assert.ok(($('#note-save') as HTMLButtonElement).disabled, 'nothing to save yet');
    await click($('#note-kind-risk'));
    await type($('#note-input'), 'deleted is a string column');
    await click($('#note-save'));

    const sent = page.requests.find((request) => request.method === 'POST' && request.path === '/api/notes')!;
    assert.deepEqual(sent.body, {
      file: 'src/orders.ts',
      side: 'new',
      start: 10,
      end: 10,
      lines: [LINE_10],
      kind: 'risk',
      text: 'deleted is a string column',
    });
    assert.equal($$('#note-composer').length, 0);
    const card = $('#code [data-part="line-note"][data-note="n1"]');
    assert.equal(card.querySelector('[data-part="rn-meta"]')!.textContent, 'You');
    assert.equal(card.querySelector('[data-part="rn-text"]')!.textContent, 'deleted is a string column');
    assert.ok(line(10).matches('.noted.k-risk'));
    assert.ok(ticks().includes('risk N10'), 'the ruler ticks it, as it does a concern');
    assert.equal(status().label, 'Note added');
  },
  undefined,
  undefined,
  // no review: the agent's bug on line 10 would take the ruler's tick
  () => ({ ...payload, review: null }),
);

pageTest('n no longer writes a note; the code menu notes the selected lines; Esc leaves the composer', async () => {
  await key('n');
  assert.equal($$('#note-composer').length, 0);
  await selectRows($('#code .row[data-line="10"]'), $('#code .row[data-line="11"]'));
  await rightClick($('#code .row[data-line="11"]'));
  await click($('#code-menu-note'));
  assert.equal($('#note-composer [data-part="rn-meta"]').textContent, 'orders.ts:10–11');
  fireEvent.keyDown($('#note-input'), { key: 'Escape' });
  await settle();
  assert.equal($$('#note-composer').length, 0);
});

pageTest('a removed line takes a note on the old side, by its old number', async (page) => {
  await rightClick($('#code .row.removed[data-old="17"]'));
  await click($('#code-menu-note'));
  assert.equal($('#note-composer [data-part="rn-meta"]').textContent, 'orders.ts: removed 17');
  await type($('#note-input'), 'was this exported?');
  fireEvent.keyDown($('#note-input'), { key: 'Enter' }); // Enter saves, Shift Enter is a new line
  await settle();
  const sent = page.requests.find((request) => request.method === 'POST' && request.path === '/api/notes')!;
  const body = sent.body as ReaderNote;
  assert.deepEqual(
    [body.side, body.start, body.end, body.kind],
    ['old', 17, 17, 'question'],
    'a question, unless picked',
  );
  assert.equal($('#code [data-part="line-note"]:not([data-finding]) [data-part="rn-meta"]').textContent, 'You');
  assert.equal($$('#note-kind-note').length, 0, 'no plain note to pick');
});

test('a note is edited in place and resolved; one whose line changed says so; one whose lines are gone is listed above the code', async () => {
  const page = await openWithNotes([
    storedNote(),
    storedNote({ id: 'n2', start: 11, end: 11, lines: ['  return rows.map(toOrderOld);'], kind: 'bug', text: 'mine' }),
    storedNote({ id: 'n3', start: 90, end: 91, lines: ['a', 'b'], kind: 'bug', text: 'gone' }),
  ]);
  try {
    assert.equal(
      $('#code [data-part="line-note"][data-note="n2"] [data-part="rn-meta"]').textContent,
      'You · line changed since',
    );
    assert.ok($('#code [data-part="outdated-notes"] [data-part="line-note"][data-note="n3"]'));
    assert.equal(
      $('#code [data-part="outdated-notes"] [data-part="rn-meta"]').textContent,
      'You · outdated: its lines are gone',
    );

    await click($('#code [data-part="line-note"][data-note="n1"] [data-part="rn-edit"]'));
    assert.equal(($('#note-input') as HTMLTextAreaElement).value, 'deleted is a string column');
    assert.equal($$('#code [data-part="line-note"][data-note="n1"]').length, 0, 'its composer takes its place');
    await click($('#note-kind-question'));
    await type($('#note-input'), 'is deleted a string column?');
    await click($('#note-save'));
    const edit = page.requests.find((request) => request.method === 'POST' && request.path === '/api/notes/n1')!;
    assert.deepEqual(edit.body, { kind: 'question', text: 'is deleted a string column?' });
    assert.ok($('#code [data-part="line-note"].k-question[data-note="n1"]'));

    await click($('#code [data-part="line-note"][data-note="n1"] [data-part="rn-resolve"]'));
    assert.ok(page.requests.some((request) => request.method === 'DELETE' && request.path === '/api/notes/n1'));
    assert.equal($$('#code [data-part="line-note"][data-note="n1"]').length, 0);
  } finally {
    await close();
  }
});

test('a fold a note kept open stays open once the note is resolved, until the folds are used', async () => {
  await openWithNotes([storedNote({ start: 9, end: 9, lines: ['the log line'] })], { review: null });
  try {
    const fold = () => $('#code .row[data-line="9"]').closest('.region')!;
    assert.ok(fold().classList.contains('has-note'), 'its note keeps it open');
    await click($('#code [data-part="line-note"][data-note="n1"] [data-part="rn-resolve"]'));
    assert.equal($$('#code [data-part="line-note"]').length, 0);
    assert.ok(fold().classList.contains('has-note'), 'as it was, so the code under it stays put');
    await key('c');
    assert.ok(!fold().classList.contains('has-note') && !fold().classList.contains('open'));
  } finally {
    await close();
  }
});

test("the review's open findings count as notes: one copy hands both over, the panel has none", async () => {
  await openWithNotes([storedNote()]);
  try {
    assert.equal($$('#review-copy').length, 0);
    assert.match($('#review-handoff').textContent!, /Copy 4 notes for your agent/);
    await click($('#review-handoff'));
    const text = await navigator.clipboard.readText();
    assert.ok(
      text.startsWith(
        'Act on these lens review notes: some the reviewer wrote, some the review raised and the reviewer kept.',
      ),
    );
    assert.ok(text.includes('[risk · reviewer] src/orders.ts:10'));
    assert.ok(text.includes('[bug · review] src/orders.ts:10 — findOrders'));
    assert.ok($('#review-handoff').hasAttribute('data-copied'));
    assert.notEqual(status().label, 'Copied 4', 'the button says it, not the status bar');
  } finally {
    await close();
  }
});

test('your notes are marked in the tree, and ⇧N steps through them', async () => {
  const removedNote = storedNote({
    id: 'n2',
    side: 'old',
    start: 17,
    end: 17,
    lines: ['export function legacyTotal(rows: Order[]): number {'],
    kind: 'question',
    text: 'gone for good?',
  });
  await openWithNotes([removedNote, storedNote()]);
  try {
    const file = $$('#nav [data-part="file"]').find((row) => row.textContent!.includes('orders.ts'))!;
    // each kind's signal icon, as a change's card shows them, counting the agent's findings on the file too
    assert.deepEqual(
      [...file.querySelectorAll('[data-part="file-mark"] [data-kind]')].map((icon) => icon.getAttribute('data-tip')),
      [
        '1 possible bug from the review',
        '1 risk of yours',
        '1 question of yours, 1 from the review',
        '1 may break callers from the review',
      ],
    );
    assert.equal(file.querySelector('[data-part="file-mark"] [data-kind="question"]')!.textContent, '2');

    const landed = () => $$('#code .row.landed').map((row) => row.dataset.line ?? '−' + row.dataset.old);
    await key('N', { shiftKey: true });
    assert.deepEqual(landed(), ['10'], 'in the order of the code');
    await key('N', { shiftKey: true });
    assert.deepEqual(landed(), ['−17']);
    await key('N', { shiftKey: true });
    assert.deepEqual(landed(), ['−17'], 'no file after it holds one');
  } finally {
    await close();
  }
});

test('the review pill copies from the first note, and once every file is viewed that is what comes next', async () => {
  await openWithNotes([storedNote()], { review: null });
  try {
    assert.equal($('#review-handoff').textContent!.trim(), 'Copy 1 note for your agent', 'before anything is viewed');
    assert.equal($('#review-handoff').dataset.variant, 'ghost');
    await key('m');
    assert.equal($('#review-handoff').dataset.variant, 'primary');
    assert.equal($('#review-next').textContent!.trim(), 'All 1 viewed');
    assert.equal($('#review-handoff').textContent!.trim(), 'Copy 1 note for your agent');
    await click($('#review-handoff'));
    assert.ok((await navigator.clipboard.readText()).includes('1. [risk · reviewer] src/orders.ts:10'));
    assert.ok($('#review-handoff').hasAttribute('data-copied'));
  } finally {
    await close();
  }
  // nothing for the agent: the pill only says it's done
  await openWithNotes([], { review: null });
  try {
    await key('m');
    assert.equal($('#review-next').textContent!.trim(), 'All 1 file viewed');
    assert.equal($$('#review-handoff').length, 0);
  } finally {
    await close();
  }
});

test('without a review, the pill copies the notes for the agent', async () => {
  await openWithNotes([storedNote()], { review: null });
  try {
    assert.match($('#review-handoff').textContent!, /Copy 1 note for your agent/);
    await click($('#review-handoff'));
    assert.ok((await navigator.clipboard.readText()).includes('1. [risk · reviewer] src/orders.ts:10'));
    assert.ok($('#review-handoff').hasAttribute('data-copied'));
  } finally {
    await close();
  }
});

pageTest(
  'the code menu copies the lines and their place; anywhere but a line, the browser keeps its menu',
  async () => {
    await selectRows($('#code .row[data-line="10"]'), $('#code .row[data-line="11"]'));
    await rightClick($('#code .row[data-line="11"]'));
    assert.ok($('#code .row[data-line="10"]').classList.contains('ask-sel'), 'inside the selection: it stays');
    await click($('#code-menu-place'));
    assert.equal(await navigator.clipboard.readText(), 'src/orders.ts:10–11');
    await click($('#code-menu-copy'));
    assert.equal(await navigator.clipboard.readText(), LINE_10 + '\n  return rows.map(toOrder);\n');

    const outside = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    $('#nav').dispatchEvent(outside);
    assert.ok(!outside.defaultPrevented, 'the sidebar keeps the browser menu');
    const pill = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    $('#code .pill-row').dispatchEvent(pill);
    assert.ok(!pill.defaultPrevented, "a fold's pill isn't a line");
  },
);
