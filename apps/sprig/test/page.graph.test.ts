// The graph's rows and a commit's detail, as the reader meets them: a sha is clicked to copy it (CopyCommand's quiet
// look), and says so; the click picks nothing.

import { afterAll, beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { fixture, sh, type Fixture } from './helpers.ts';
import { $, $$, click, must, openPage, text, until, type SprigPage } from './fixtures/page.ts';

let repo: Fixture;
let page: SprigPage;
let head: string;
beforeAll(async () => {
  repo = fixture();
  repo.commit('second', { 'second.txt': 'second\n' });
  head = sh(repo.repo, 'rev-parse', 'HEAD').trim();
  page = await openPage(repo);
}, 30_000);
afterAll(async () => {
  await page.close();
  repo.cleanup();
});

const row = (sha: string) => $(`[data-part="graph-row"][data-sha="${sha}"]`);
const copied: string[] = [];

test("a row's sha copies the whole sha, says Copied, and doesn't pick the row", async () => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (value: string) => void copied.push(value) },
  });
  const sha = await until(() => row(head)?.querySelector<HTMLElement>('[data-part="copy-cmd"]'), "the head's sha");
  assert.equal(sha.textContent, head.slice(0, 7));
  const since = page.calls.length;
  await click(sha);
  await until(() => sha.dataset.copied, 'the copy');
  assert.deepEqual(copied, [head]);
  assert.equal(sha.textContent, 'Copied');
  assert.equal(row(head)!.dataset.selected, undefined, 'the row stays unpicked');
  assert.ok(!page.callsSince(since).includes('repo:commit'), 'no detail opened');
  await until(() => !sha.dataset.copied && sha.textContent === head.slice(0, 7), 'the sha back', 3000);
});

test("a commit's detail: its sha in the facts copies it, and no unlabeled copy button", async () => {
  await click(must(`[data-part="graph-row"][data-sha="${head}"] [data-part="graph-msg"]`));
  await until(() => text('[data-part="detail-title"]') === 'second', 'the commit detail');
  assert.equal($$('[aria-label="Copy sha"]').length, 0);
  const sha = must('[data-part="detail-panel"] [data-part="copy-cmd"]');
  assert.equal(sha.textContent, head.slice(0, 7));
  await click(sha);
  await until(() => sha.dataset.copied, 'the copy');
  assert.deepEqual(copied, [head, head]);
});
