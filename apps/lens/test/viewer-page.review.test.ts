/// <reference types="bun" />
// The viewer page: the agent's review in the code view: the header's button, the review panel (Overview,
// Findings, Drawings), and the findings under their lines. The harness is test/fixtures/viewerPage.ts.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import type { ViewerPayload } from '../src/cli-app/render/web/server.ts';
import { fireEvent } from '@testing-library/dom';
import {
  payload,
  findOrdersId,
  postedMarks,
  postedView,
  open,
  close,
  settle,
  key,
  click,
  $,
  $$,
  pageTest,
  pick,
  status,
  usePage,
} from './fixtures/viewerPage.ts';

usePage();

const tabs = () =>
  $$('#review-panel [role="tablist"] [data-part="tab"]').map(
    (tab) => tab.textContent!.trim() + (tab.hasAttribute('data-active') ? '*' : ''),
  );
const findingRows = () => $$('[data-part="finding-row"]').map((row) => row.dataset.kind + ' ' + row.textContent);
const findingCards = () => $$('#code [data-part="line-note"][data-note="finding"]').map((card) => card.dataset.kind);
/** The code's column, beside or over the panel */
const codeColumn = () => $('#code').closest<HTMLElement>('.\\@container\\/editor')!;

pageTest('a done review: the header button opens and closes the panel under the code (p)', async () => {
  const button = $('#review-btn');
  assert.equal(button.dataset.phase, 'done');
  assert.equal(button.textContent!.trim(), 'Review');
  assert.equal($$('#review-more').length, 0, 'nothing to say: no dropdown');
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal($('#review-panel').dataset.dock, 'bottom');
  assert.deepEqual(tabs(), ['Overview*', 'Findings 3']);

  await key('p');
  assert.ok($('#review-panel').hasAttribute('data-closed'), 'closed, it folds to its tab row');
  assert.deepEqual(tabs(), ['Overview', 'Findings 3']);
  assert.equal($('#review-btn').getAttribute('aria-pressed'), 'false');
  // a tab opens it again, on that tab
  await click($('#review-tab-findings'));
  assert.ok(!$('#review-panel').hasAttribute('data-closed'));
  assert.deepEqual(tabs(), ['Overview', 'Findings 3*']);
  await click($('#review-close'));
  assert.ok($('#review-panel').hasAttribute('data-closed'));
  await click($('#review-btn'));
  assert.ok(!$('#review-panel').hasAttribute('data-closed'));
});

pageTest("the Overview: the agent's account, and how many it flagged of each kind, to read only", async () => {
  assert.equal($('[data-part="review-title"]').textContent, payload.label ?? 'The changes');
  assert.match($('[data-part="no-overview"]').textContent!, /The agent wrote no overview of this diff/);
  assert.deepEqual(
    $$('[data-part="review-count"]').map((count) => count.textContent),
    ['1 possible bug', '1 question', '1 may break callers'],
  );
  assert.equal($$('[data-part="review-count"] button, button[data-part="review-count"]').length, 0, 'no filter');
  assert.equal($$('[data-part="review-clean"]').length, 0);
});

test("the agent's title heads the overview; its backticks read as code, and its findings' text stays text", async () => {
  const review = payload.review!;
  const units = review.units.map((unit) =>
    unit.review?.concerns.length && unit.name === 'findOrders'
      ? {
          ...unit,
          review: { ...unit.review, concerns: [{ ...unit.review.concerns[0], text: 'Empty `ids` <b>throws</b>' }] },
        }
      : unit,
  );
  const overview = { what: 'Adds `limit`.\n\nAnd pages.', title: 'Orders page by default', stale: false };
  await open({}, '', '', { ...payload, review: { ...review, units, overview } });
  try {
    assert.equal($('[data-part="review-title"]').textContent, 'Orders page by default');
    assert.deepEqual(
      $$('[data-part="review-what"] p').map((paragraph) => paragraph.textContent),
      ['Adds limit.', 'And pages.'],
    );
    assert.equal($('[data-part="review-what"] code').textContent, 'limit');
    const text = $('#code [data-part="line-note"][data-kind="bug"] [data-part="rn-text"]');
    assert.equal(text.querySelector('code')?.textContent, 'ids');
    assert.equal(text.querySelector('b'), null, "the agent's text stays text");
    assert.match(text.textContent!, /<b>throws<\/b>/);
  } finally {
    await close();
  }
});

pageTest('the Findings tab lists them by file, one line each; a click lands on its line, its card ringed', async () => {
  await click($('#review-tab-findings'));
  const file = $('[data-part="finding-file"]');
  assert.equal(file.dataset.path, 'src/orders.ts');
  assert.match(file.firstElementChild!.textContent!, /orders\.tssrc3$/);
  assert.deepEqual(findingRows(), [
    'bug deleted is a string column',
    'question did anything still call it?',
    'breaks callers of legacyTotal no longer compile',
  ]);
  assert.equal($$('[data-part="findings-resolved"]').length, 0);
  await click($$('[data-part="finding-row"]')[1]);
  assert.ok($('#code .row[data-old="17"]').classList.contains('landed'), 'on the removed line it cites');
  assert.ok($('#code [data-part="line-note"][data-kind="question"]').hasAttribute('data-focused'));
  assert.ok($('[data-part="finding-row"][data-kind="question"]').hasAttribute('data-selected'));
  // its file's row folds its findings
  await click(file.firstElementChild!);
  assert.deepEqual(findingRows(), []);
});

pageTest(
  "each finding sits under its line, flagged in its kind's color; a caller it may break on its unit's first",
  async () => {
    assert.deepEqual(findingCards(), ['bug', 'question', 'breaks']);
    const line = $('#code .row[data-line="10"]');
    assert.ok(line.classList.contains('flagged') && line.classList.contains('k-bug'));
    assert.equal((line.nextElementSibling as HTMLElement).dataset.kind, 'bug', 'under its line');
    const removed = $('#code .row[data-old="17"]');
    assert.ok(removed.classList.contains('flagged'));
    const breaks = $('#code [data-part="line-note"][data-kind="breaks"]');
    assert.deepEqual(
      [...breaks.querySelectorAll('[data-part="callers"] [data-peek]')].map((caller) => caller.textContent),
      ['src/report.ts:3'],
    );
  },
);

pageTest(
  "resolving a finding takes it out of the code and into the Findings tab's Resolved, where it comes back",
  async (page) => {
    await click($('#code [data-part="line-note"][data-kind="bug"] [data-part="rn-resolve"]'));
    assert.deepEqual(findingCards(), ['question', 'breaks']);
    assert.ok(!$('#code .row[data-line="10"]').classList.contains('flagged'));
    assert.deepEqual(
      postedMarks(page).map((change) => (change as { mark: string }).mark),
      ['dismissed'],
      'kept by the server',
    );
    assert.deepEqual(tabs(), ['Overview*', 'Findings 2']);
    await click($('#review-tab-findings'));
    const resolved = $('[data-part="findings-resolved"]');
    assert.match(resolved.textContent!, /^Resolved1$/);
    await click(resolved.firstElementChild!);
    await click($('[data-part="findings-resolved"] [data-part="finding-row"]'));
    // opened from there, its card shows (unflagged), to restore it
    const card = $('#code [data-part="line-note"][data-kind="bug"]');
    assert.ok(card.hasAttribute('data-resolved'));
    assert.match(card.querySelector('[data-part="rn-meta"]')!.textContent!, /resolved/);
    assert.ok(!$('#code .row[data-line="10"]').classList.contains('flagged'));
    await click(card.querySelector('[data-part="rn-restore"]')!);
    assert.deepEqual(findingCards(), ['bug', 'question', 'breaks']);
    assert.equal($$('[data-part="findings-resolved"]').length, 0);
  },
);

pageTest("the tree marks a file's open findings, and a resolved one leaves its mark", async () => {
  const marks = () =>
    $$('#nav [data-part="file"]')
      .filter((row) => row.querySelector('[data-part="file-mark"]'))
      .map(
        (row) =>
          row.querySelector('[data-part="fname"]')!.textContent +
          ' ' +
          [...row.querySelectorAll<HTMLElement>('[data-part="file-mark"] [data-kind]')]
            .map((icon) => icon.dataset.kind)
            .join(','),
      );
  assert.deepEqual(marks(), ['orders.ts bug,question,breaks'], 'no notes of the reader: the findings alone');
  assert.equal(
    $('#nav [data-part="file-mark"] [data-kind="bug"]').getAttribute('data-tip'),
    '1 possible bug from the review',
  );
  await click($('#code [data-part="line-note"][data-kind="bug"] [data-part="rn-resolve"]'));
  assert.deepEqual(marks(), ['orders.ts question,breaks']);
});

pageTest('open findings go along to the agent as notes do, callers and all; a resolved one stays out', async () => {
  assert.equal($$('#review-copy').length, 0, 'the panel has no copy of its own');
  const card = $('#code [data-part="line-note"][data-kind="breaks"]');
  assert.equal(card.querySelector('[data-part="rn-meta"]')!.textContent, 'from the review · goes along to your agent');
  assert.match($('[data-part="notes-for-agent"]').textContent!, /^3 notes for your agent/);
  await click($('#code [data-part="line-note"][data-kind="bug"] [data-part="rn-resolve"]'));
  await click($('#notes-copy'));
  const text = await navigator.clipboard.readText();
  assert.ok(text.startsWith('Act on these notes a lens review raised and the reviewer kept.'));
  assert.match(
    text,
    /2\. \[breaks callers · review\] src\/orders\.ts — legacyTotal\n {3}callers of legacyTotal no longer compile\n {3}Callers: src\/report\.ts:3\n/,
  );
  assert.doesNotMatch(text, /deleted is a string column/, 'resolved');
  // all resolved: nothing to copy
  await click($('#code [data-part="line-note"][data-kind="question"] [data-part="rn-resolve"]'));
  await click($('#code [data-part="line-note"][data-kind="breaks"] [data-part="rn-resolve"]'));
  assert.equal($$('[data-part="notes-for-agent"], #notes-copy').length, 0);
});

test('findings on code that changed since: dimmed, marked, and the panel says the review is out of date', async () => {
  const review = payload.review!;
  const unit = review.units.find((candidate) => candidate.name === 'findOrders')!;
  const stale = {
    ...unit,
    stale: true,
    staleHash: 'oldhash',
    review: null,
    staleConcerns: unit.review!.concerns,
  };
  await open({}, '', '', {
    ...payload,
    review: { ...review, units: review.units.map((candidate) => (candidate === unit ? stale : candidate)) },
  });
  try {
    const card = $('#code [data-part="line-note"][data-kind="bug"]');
    assert.ok(card.hasAttribute('data-changed'));
    assert.match(card.querySelector('[data-part="rn-meta"]')!.textContent!, /the line changed since/);
    const strip = $('#review-panel [data-part="review-fresh"]');
    assert.equal(strip.dataset.fresh, 'stale');
    assert.match(strip.textContent!, /Out of date/);
    await click($('#review-tab-findings'));
    assert.ok($('[data-part="finding-row"][data-kind="bug"]').hasAttribute('data-stale'));
    assert.ok($('#review-panel [data-part="review-fresh"]'), 'on every tab');
  } finally {
    await close();
  }
});

pageTest('a newer review ready: the strip shows it in place of this one', async () => {
  const undo = (() => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL, init?: RequestInit) =>
      String(input).includes('/api/stamp')
        ? new Response(JSON.stringify({ review: payload.review!.stamp! + 1, change: payload.changeStamp }))
        : realFetch(input, init)) as typeof fetch;
    return () => (globalThis.fetch = realFetch);
  })();
  window.dispatchEvent(new Event('focus'));
  await settle();
  undo();
  const strip = $('#review-panel [data-part="review-fresh"]');
  assert.equal(strip.dataset.fresh, 'newer');
  await click(strip.querySelector('button')!);
  await settle();
  assert.equal($$('[data-part="review-fresh"]').length, 0);
  assert.deepEqual(status(), { kind: 'done', label: 'New review loaded', detail: '' });
});

pageTest(
  'the panel moves beside the code and back, maximizes over it, and fills the editor with no file open',
  async () => {
    await click($('#review-dock'));
    assert.equal($('#review-panel').dataset.dock, 'right');
    assert.ok(codeColumn().parentElement!.classList.contains('flex-row'), 'side by side');
    assert.equal($('#review-resizer').dataset.axis, 'x');
    await click($('#review-dock'));
    assert.equal($('#review-panel').dataset.dock, 'bottom');
    assert.ok(codeColumn().parentElement!.classList.contains('flex-col'));
    assert.equal($('#review-resizer').dataset.axis, 'y');

    await click($('#review-max'));
    assert.ok($('#review-panel').hasAttribute('data-fills'));
    assert.equal(codeColumn().style.display, 'none', 'the code is out of sight');
    assert.equal($('#review-max').getAttribute('aria-pressed'), 'true');
    // a finding's line brings the code back
    await click($('#review-tab-findings'));
    await click($('[data-part="finding-row"]'));
    assert.ok(!$('#review-panel').hasAttribute('data-fills'));
    assert.equal(codeColumn().style.display, '');

    await key('w');
    assert.ok($('#review-panel').hasAttribute('data-fills'), 'no file open: the review is the editor');
    assert.equal($$('#review-dock, #review-max, #review-close').length, 0);
    await key('p');
    assert.ok(!$('#review-panel').hasAttribute('data-closed'), 'nothing to fold it under');
  },
);

/** What the page told the server of the panel's place in this repository */
const postedRepoView = (page: { requests: { method: string; path: string; body: unknown }[] }) =>
  page.requests.filter((request) => request.path === '/api/repo-view').map((request) => request.body);

pageTest("the panel's place, size and closing are kept for the repository", async (page) => {
  await click($('#review-dock'));
  await key('p');
  await key('p');
  fireEvent.keyDown($('#review-resizer'), { key: 'Home' });
  await settle();
  assert.deepEqual(postedRepoView(page), [
    { panelDock: 'right' },
    { panelClosed: true },
    { panelClosed: false },
    { panelSize: { right: 960 } },
  ]);
  assert.equal($('#review-panel').style.width, '960px');
});

pageTest(
  "opened where it was left in this repository: over Settings' default dock",
  async () => {
    const panel = $('#review-panel');
    assert.ok(panel.hasAttribute('data-closed'));
    await key('p');
    assert.equal(panel.dataset.dock, 'right', 'not the default');
    assert.equal(panel.style.width, '600px');
  },
  { panelDock: 'bottom' },
  '',
  () => ({ ...payload, repoView: { panelDock: 'right', panelClosed: true, panelSize: { right: 600 } } }),
);

pageTest(
  "Settings' default dock: where it opens in a repository where it wasn't moved; picked, the panel moves there",
  async (page) => {
    assert.equal($('#review-panel').dataset.dock, 'right');
    await key(',');
    await click($('#settings-tab-ai'));
    assert.ok($('[data-page="ai"] #panel-dock'), 'on the AI page');
    assert.equal($$('#settings-tab-review').length, 0);
    assert.equal($('#panel-dock').dataset.value, 'right');
    await pick($('#panel-dock'), 'bottom');
    assert.deepEqual(postedView(page).at(-1), { panelDock: 'bottom' });
    assert.deepEqual(postedRepoView(page), [{ panelDock: 'bottom' }], 'and this repository keeps it');
    assert.equal($('#review-panel').dataset.dock, 'bottom');
  },
  { panelDock: 'right' },
);

pageTest(
  'nothing to review: no button and no panel',
  async () => {
    assert.equal($$('#review-btn, #review-more, #review-panel').length, 0);
    await key('p');
    assert.equal($$('#review-panel').length, 0);
  },
  {},
  '',
  () => ({ ...payload, review: { ...payload.review!, units: [] } }),
);

pageTest(
  'opened on the review (`--review`): the panel is open',
  async () => {
    assert.ok(!$('#review-panel').hasAttribute('data-closed'));
  },
  {},
  '#review',
);

test('a diff that ends at a branch another worktree has: the dropdown says to review it there', async () => {
  const fresh = payload.review!;
  const worktree = { root: '/repos/shop-feature', command: 'cd /repos/shop-feature && lens diff main...feature' };
  payload.review = {
    ...fresh,
    checkout: { branch: 'feature', worktree },
    units: fresh.units.map((unit) => ({ ...unit, review: null })),
  };
  try {
    const page = await open();
    assert.equal($('#review-more').dataset.phase, 'checkout');
    await click($('#review-more'));
    const how = $('[data-part="review-menu"]');
    assert.match(
      how.textContent!,
      /this diff ends at feature, which is checked out in \/repos\/shop-feature: review it there\./,
    );
    assert.equal(how.querySelector('[data-part="worktree-root"]')!.textContent, '/repos/shop-feature');
    assert.deepEqual(
      [...how.querySelectorAll('[data-part="copy-cmd-text"]')].map((command) => command.textContent),
      [worktree.command],
    );
    // its path opens it in a tab (the app's): the server is asked, as for a worktree it makes
    await click(how.querySelector('[data-part="checkout-worktree"]')!);
    await settle();
    assert.deepEqual(
      page.requests.filter((request) => request.path === '/api/worktree').map((request) => request.method),
      ['POST'],
    );
  } finally {
    payload.review = fresh;
    await close();
  }
});

test('a diff that ends at a branch not checked out: a worktree or a checkout, and once checked out, what to run', async () => {
  const fresh = payload.review!;
  payload.review = {
    ...fresh,
    checkout: { branch: 'feature', worktree: null },
    units: fresh.units.map((unit) => ({ ...unit, review: null })),
  };
  try {
    await open();
    await click($('#review-more'));
    const how = $('[data-part="review-menu"]');
    assert.match(
      how.textContent!,
      /this diff ends at feature, which isn't checked out here: review it in a new worktree\.Or check it out yourself:/,
    );
    assert.deepEqual(
      [...how.querySelectorAll('[data-part="copy-cmd-text"]')].map((command) => command.textContent),
      ['git checkout feature'],
    );

    // the reader checks it out: the server reads the review under that branch's key, and the page follows
    const unreviewed = payload.review;
    payload.review = { ...unreviewed, key: unreviewed.key + '-feature', checkout: null };
    window.dispatchEvent(new Event('focus'));
    await settle();
    assert.equal($('#review-more').dataset.phase, 'unwritten');
    assert.deepEqual(status(), {
      kind: 'done',
      label: 'Another branch is checked out: the review is read for it',
      detail: '',
    });
    await click($('#review-more'));
    assert.deepEqual(
      $$('[data-part="review-menu"] [data-part="copy-cmd-text"]').map((command) => command.textContent),
      [fresh.command, fresh.cli],
    );
  } finally {
    payload.review = fresh;
    await close();
  }
});

test('Review in a worktree: lens makes it, and the dropdown turns into reviewing it there', async () => {
  const fresh = payload.review!;
  payload.review = {
    ...fresh,
    checkout: { branch: 'feature', worktree: null },
    units: fresh.units.map((unit) => ({ ...unit, review: null })),
  };
  const page = await open();
  try {
    await click($('#review-more'));
    const button = $('[data-part="review-menu"] [data-part="review-worktree"]') as HTMLButtonElement;
    assert.equal(button.textContent, 'review it in a new worktree');
    await click(button);
    await settle();
    assert.deepEqual(
      page.requests.filter((request) => request.path === '/api/worktree').map((request) => request.method),
      ['POST'],
    );
    if (!document.querySelector('[data-part="review-menu"] [data-part="worktree-root"]'))
      await click($('#review-more'));
    const how = $('[data-part="review-menu"]');
    assert.match(
      how.textContent!,
      /which is checked out in \/repos\/shop\/\.lens\/worktrees\/6de10a6437ab: review it there\./,
    );
    assert.equal($$('[data-part="review-worktree"]').length, 0, 'made: nothing more to make');
  } finally {
    payload.review = fresh;
    await close();
  }
});

/** The fixture's review with a preview and a sequence drawn */
function withDrawings(before: string | null = null): ViewerPayload {
  const review = payload.review!;
  const id = (name: string) => review.units.find((unit) => unit.name === name)!.id;
  const find = id('findOrders'),
    legacy = id('legacyTotal');
  return {
    ...payload,
    review: {
      ...review,
      previews: [
        {
          title: 'Orders page',
          units: [find, legacy],
          now: '/api/preview/0123456789abcdef.html',
          before,
          stale: false,
        },
      ],
      sequences: [
        {
          title: 'List orders',
          lanes: ['route', 'repo'],
          units: [find, legacy],
          stale: true,
          steps: [
            {
              from: 'route',
              to: 'repo',
              label: 'findOrders(user)',
              was: 'findOrders(all)',
              change: 'changed',
              unit: find,
              line: 'N10',
            },
            { from: 'repo', to: 'route', label: 'legacyTotal()', change: 'removed', unit: legacy, line: 'O17' },
            { from: 'repo', to: 'repo', label: 'skip deleted', change: 'added', unit: find, line: 'N10' },
            { from: 'repo', to: 'route', label: 'orders' },
          ],
        },
      ],
    },
  };
}

pageTest(
  "the Drawings tab: one drawing at the panel's width, the others as buttons; a step lands on its line",
  async (page) => {
    const legacy = payload.review!.units.find((unit) => unit.name === 'legacyTotal')!.id;
    assert.deepEqual(tabs(), ['Overview*', 'Findings 3', 'Drawings 2']);
    await click($('#review-tab-drawings'));
    assert.deepEqual(
      $$('[data-part="drawing-picker"] button').map((button) => [
        button.textContent!.trim(),
        button.getAttribute('aria-pressed'),
      ]),
      [
        ['Orders page', 'true'],
        ['List orders', 'false'],
      ],
    );
    const frame = $('[data-part="drawing-shown"] [data-part="preview-card"] iframe') as HTMLIFrameElement;
    assert.equal(frame.getAttribute('src'), '/api/preview/0123456789abcdef.html');
    assert.equal(frame.getAttribute('sandbox'), 'allow-scripts', 'scripts, but never its own origin');
    // a unit's chip outlines it in the preview; again, and it's off
    const chip = () =>
      $$('[data-part="preview-card"] [data-part="drawing-unit"]').find((button) =>
        button.textContent!.includes('legacyTotal'),
      )!;
    await click(chip());
    assert.equal(frame.getAttribute('src'), '/api/preview/0123456789abcdef.html#' + encodeURIComponent(legacy));
    await click(chip());
    assert.equal(frame.getAttribute('src'), '/api/preview/0123456789abcdef.html');

    // the frame tells the page its height, and nothing else
    const frameWindow = new EventTarget() as unknown as Window;
    const post = async (data: unknown, source: Window = frameWindow) => {
      Object.defineProperty($('iframe'), 'contentWindow', { value: frameWindow, configurable: true });
      window.dispatchEvent(new MessageEvent('message', { data, source }));
      await settle();
    };
    await post({ lens: true, type: 'size', height: 5000 });
    assert.equal(frame.style.height, '900px', 'as tall as its screen, up to a limit');
    await post({ lens: false, type: 'size', height: 200 });
    await post({ lens: true, type: 'size', height: 200 }, new EventTarget() as unknown as Window);
    assert.equal(frame.style.height, '900px', 'another window, or not lens: not heard');

    await click($$('[data-part="drawing-picker"] button')[1]);
    const steps = () => $$('[data-part="drawing-shown"] [data-part="seq-step"] text').map((label) => label.textContent);
    assert.deepEqual(steps(), ['findOrders(user)', 'skip deleted', 'orders'], 'now: every step but the removed one');
    assert.equal($('[data-part="sequence-card"] [data-part="drawing-stale"]').textContent, 'code changed since');
    await click($('[data-part="sequence-card"] [data-value="before"]'));
    assert.deepEqual(steps(), ['findOrders(all)', 'legacyTotal()', 'orders']);
    fireEvent.click($('[data-part="seq-step"][data-kind="removed"]'));
    await settle();
    assert.ok($('#code .row[data-old="17"]').classList.contains('landed'), 'on the removed line it cites');
    // the drawing's cited lines are marked in the code
    assert.ok($('#code .row[data-line="10"]').classList.contains('cited'));

    // the switch: off, no drawings, and the server keeps it for the next review
    await click($('#build-previews'));
    assert.deepEqual(
      page.requests.filter((request) => request.path === '/api/settings').map((request) => request.body),
      [{ buildPreviews: false }],
    );
    assert.deepEqual(tabs(), ['Overview*', 'Findings 3']);
    assert.ok(!$('#code .row[data-line="10"]').classList.contains('cited'));
  },
  {},
  '',
  () => withDrawings(),
);

pageTest(
  "a drawing expands into a big dialog that shares its card's moment and outline; a step closes it on its line",
  async () => {
    const dialog = () => document.querySelector<HTMLElement>('[data-part="drawing-dialog"]');
    const cardFrame = () => $('[data-part="preview-card"] > div > iframe') as HTMLIFrameElement;
    const dialogFrame = () => dialog()!.querySelector('iframe')!;
    await click($('#review-tab-drawings'));
    assert.equal(dialog(), null, 'nothing loads twice until it is expanded');
    await click($('[data-part="preview-card"] [data-part="drawing-expand"]'));
    assert.ok(dialog()?.hasAttribute('data-open'), 'open, as a modal');
    assert.equal(dialogFrame().getAttribute('src'), '/api/preview/0123456789abcdef.html');
    assert.ok(dialogFrame().hasAttribute('data-fill'));
    await click(dialog()!.querySelector('[data-value="before"]')!);
    assert.equal(dialogFrame().getAttribute('src'), '/api/preview/fedcba9876543210.html');
    assert.equal(cardFrame().getAttribute('src'), '/api/preview/fedcba9876543210.html', 'one moment for both');

    // a click on the dim around it closes it: one that was pressed there too (Modal's)
    const dim = $('[data-part="scrim"][data-open]');
    fireEvent.pointerDown(dim, { pointerType: 'mouse', button: 0 });
    fireEvent.mouseDown(dim, { button: 0 });
    fireEvent.pointerUp(dim, { pointerType: 'mouse', button: 0 });
    fireEvent.mouseUp(dim, { button: 0 });
    fireEvent.click(dim, { button: 0 });
    await settle();
    assert.equal(dialog(), null);

    await click($$('[data-part="drawing-picker"] button')[1]);
    await click($('[data-part="sequence-card"] [data-part="drawing-expand"]'));
    const svg = dialog()!.querySelector('[data-part="modal-body"] svg')!;
    assert.equal(svg.getAttribute('width'), null, 'sized by the dialog, not its own width');
    fireEvent.click(dialog()!.querySelector('[data-part="seq-step"][data-opens]')!);
    await settle();
    assert.equal(dialog(), null);
    assert.ok($('#code .row[data-line="10"]').classList.contains('flash'));
  },
  {},
  '',
  () => withDrawings('/api/preview/fedcba9876543210.html'),
);

function withPseudocode(on = true): ViewerPayload {
  const review = payload.review!;
  const unit = findOrdersId();
  const step = (depth: number, before: string | null, now: string | null) => ({
    depth,
    before,
    now,
    unit,
    line: 'N10',
  });
  return {
    ...payload,
    pseudocode: on,
    review: {
      ...review,
      pseudocode: [
        {
          title: 'Orders',
          rows: [
            step(0, 'list the orders', 'list the orders'),
            step(1, null, 'stop at 50'),
            step(0, 'sort them', 'sort them by date'),
          ],
          stale: false,
        },
        { title: 'Fresh', rows: [step(0, null, 'start'), step(1, null, 'finish')], stale: true },
      ],
    },
  };
}

test('Algorithms are drawings too: Before / Now, a step lands on its line; off, none', async () => {
  await open({}, '', '', withPseudocode());
  try {
    await click($('#review-tab-drawings'));
    assert.deepEqual(
      $$('[data-part="drawing-picker"] button').map((button) => button.textContent!.trim()),
      ['Orders', 'Fresh'],
    );
    assert.deepEqual(
      $$('[data-part="drawing-shown"] [data-part="algo-row"]').map((row) => row.dataset.mark),
      ['same', 'added', 'changed'],
      'Now first',
    );
    await click($('[data-part="algorithm"] [data-part="seg"] [data-value="before"]'));
    assert.deepEqual(
      $$('[data-part="drawing-shown"] [data-part="algo-row"]').map((row) => row.dataset.mark),
      ['same', 'changed'],
    );
    await click($$('[data-part="drawing-shown"] [data-part="algo-row"]')[1]);
    assert.ok($('#code .row[data-line="10"]').classList.contains('flash'));
    // an all-new algorithm has one column, and says it may be stale
    await click($$('[data-part="drawing-picker"] button')[1]);
    assert.equal($('[data-part="algorithm"]').dataset.side, 'new');
    assert.ok($('[data-part="algo-stale"]'));
  } finally {
    await close();
  }
  await open({}, '', '', withPseudocode(false));
  try {
    assert.deepEqual(tabs(), ['Overview*', 'Findings 3']);
  } finally {
    await close();
  }
});
