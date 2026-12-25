import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { clearKinds, describeKinds } from '../src/cli-app/clear.ts';

const cli = join(import.meta.dir, '..', 'src', 'cli-app', 'cli.ts');

/** A folder with three reviews' reviews in .lens/review/, and the reader's settings beside them */
function savedData(): string {
  const root = mkdtempSync(join(tmpdir(), 'lens-clear-'));
  for (const key of ['diff@main', 'diff-head-1@main', 'pr-87']) {
    const dir = join(root, '.lens', 'review', key);
    mkdirSync(join(dir, 'assets'), { recursive: true });
    writeFileSync(join(dir, 'review.json'), '{}');
    writeFileSync(join(dir, 'assets', 'a1.html'), '<p>preview</p>');
  }
  writeFileSync(join(root, '.lens', 'settings.json'), '{"buildPreviews":false}');
  writeFileSync(join(root, '.lens', 'server.json'), '{}');
  return root;
}

test("reviews: this review's folder, or every review's, and what each would remove", () => {
  const root = savedData();
  try {
    const [reviews] = describeKinds({ root, key: 'diff@main', reviewKey: 'diff@main' });
    assert.equal(reviews.id, 'reviews');
    assert.deepEqual(reviews.plans, {
      this: { count: 1, paths: ['.lens/review/diff@main/'] },
      all: {
        count: 3,
        paths: ['.lens/review/diff-head-1@main/', '.lens/review/diff@main/', '.lens/review/pr-87/'],
      },
    });
    assert.equal(reviews.warning, null);
    // no review open (paths mode): only "all" is offered
    assert.deepEqual(Object.keys(describeKinds({ root, key: null, reviewKey: null })[0].plans), ['all']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("clearing this review's agent review leaves the others, the settings and the server's file", () => {
  const root = savedData();
  try {
    const cleared = clearKinds({ root, key: 'diff@main', reviewKey: 'diff@main' }, { reviews: 'this' });
    assert.deepEqual(cleared, { reviews: { count: 1, paths: ['.lens/review/diff@main/'] } });
    assert.ok(!existsSync(join(root, '.lens', 'review', 'diff@main')));
    assert.ok(existsSync(join(root, '.lens', 'review', 'pr-87', 'review.json')));
    assert.ok(existsSync(join(root, '.lens', 'settings.json')));
    assert.ok(existsSync(join(root, '.lens', 'server.json')));

    clearKinds({ root, key: 'diff@main', reviewKey: 'diff@main' }, { reviews: 'all' });
    assert.ok(existsSync(join(root, '.lens', 'review')), 'the folder itself stays');
    assert.equal(describeKinds({ root, key: 'diff@main', reviewKey: 'diff@main' })[0].plans.all!.count, 0);
    assert.ok(existsSync(join(root, '.lens', 'settings.json')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unknown kind, or a scope the kind doesn't offer, removes nothing", () => {
  const root = savedData();
  try {
    assert.throws(
      () => clearKinds({ root, key: 'diff@main', reviewKey: 'diff@main' }, { reviews: 'all', settings: 'all' }),
      /nothing called "settings"/,
    );
    assert.throws(
      () => clearKinds({ root, key: null, reviewKey: null }, { reviews: 'this' }),
      /can't be cleared for "this"/,
    );
    assert.equal(describeKinds({ root, key: null, reviewKey: null })[0].plans.all!.count, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an agent's run on this review is said beside its reviews, not refused", () => {
  const root = savedData();
  try {
    const bundle = {
      version: 1,
      units: [
        { id: 'a.ts#f', hash: 'h1' },
        { id: 'a.ts#g', hash: 'h2' },
      ],
    };
    writeFileSync(join(root, '.lens', 'review', 'diff@main', 'bundle.json'), JSON.stringify(bundle));
    assert.match(
      describeKinds({ root, key: 'diff@main', reviewKey: 'diff@main' })[0].warning ?? '',
      /under way \(0 of 2 changes\)/,
    );
    assert.equal(
      describeKinds({ root, key: 'pr-87', reviewKey: 'pr-87' })[0].warning,
      null,
      "another review's run isn't this one's",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('lens clear lists the kinds, and clears one agent review or all of them', () => {
  const root = savedData();
  try {
    execFileSync('git', ['init', '-q'], { cwd: root });
    const lens = (...args: string[]) =>
      execFileSync(process.execPath, [cli, 'clear', ...args], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    assert.match(lens(), /^reviews {2}3 reviews\n {2}\.lens\/review\/diff-head-1@main\//);
    assert.match(lens('reviews', 'pr-87'), /cleared 1 review\n {2}- \.lens\/review\/pr-87\//);
    assert.ok(!existsSync(join(root, '.lens', 'review', 'pr-87')));
    assert.throws(() => lens('reviews', 'pr-87'), /no agent reviews saved for "pr-87"/);
    assert.throws(() => lens('reviews', '../..'), /not a review's key/);
    assert.throws(() => lens('reviews'), /takes --all, or one review's key/);
    assert.match(lens('reviews', '--all'), /cleared 2 reviews/);
    assert.ok(existsSync(join(root, '.lens', 'settings.json')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the reviews kind takes the folder they were kept in before the rename, with "all" only', () => {
  const root = savedData();
  try {
    const old = join(root, '.lens', 'summary', 'diff@main');
    mkdirSync(old, { recursive: true });
    writeFileSync(join(old, 'summary.json'), '{}');
    const at = { root, key: 'diff@main', reviewKey: 'diff@main' };
    const [reviews] = describeKinds(at);
    assert.deepEqual(reviews.plans.this, { count: 1, paths: ['.lens/review/diff@main/'] });
    assert.equal(reviews.plans.all!.count, 4);
    assert.equal(reviews.plans.all!.paths.at(-1), '.lens/summary/');
    clearKinds(at, { reviews: 'all' });
    assert.ok(!existsSync(join(root, '.lens', 'summary')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
