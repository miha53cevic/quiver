// The timings file: a host line first in each run, again after the file was cut or moved; the report.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { roundMs, timingsLog, timingStats, type Timing } from '../src/timings.ts';

const step = (run: string, name: string, ms: number, repo = 'r'): Timing => ({
  at: '2026-01-01T10:00:00.000Z',
  run,
  side: 'cli',
  name,
  ms,
  repo,
});

test("the run's host line comes first, once, and again when the file was removed", () => {
  const dir = mkdtempSync(join(tmpdir(), 'quiver-timings-'));
  const path = join(dir, 'home', 'timings.jsonl');
  const log = timingsLog({ path: () => path, app: 'demo', version: '1.2.3', maxBytes: 1_000_000 });
  log.write([step(log.run, 'a', 1)]);
  log.write([step(log.run, 'b', 2)]);
  let { timings, hosts } = log.read();
  assert.deepEqual(
    timings.map((timing) => timing.name),
    ['a', 'b'],
  );
  assert.equal(hosts.length, 1);
  assert.equal(hosts[0]!.host.demo, '1.2.3');
  rmSync(path);
  log.write([step(log.run, 'c', 3)]);
  ({ hosts } = log.read());
  assert.equal(hosts.length, 1, 'cleared: the host line again');
  log.write([]);
  assert.equal(readFileSync(path, 'utf8').split('\n').filter(Boolean).length, 2, 'nothing to write: nothing written');
});

test("a file cut to its newer half gets the run's host line again, so the report still knows the machine", () => {
  const dir = mkdtempSync(join(tmpdir(), 'quiver-timings-'));
  const path = join(dir, 'timings.jsonl');
  const log = timingsLog({ path: () => path, app: 'demo', version: '1.2.3', maxBytes: 2_000 });
  for (let index = 0; index < 40; index++) log.write([step(log.run, 'step ' + index, index)]);
  const { timings, hosts } = log.read();
  assert.ok(timings.length < 40, 'it was cut');
  assert.equal(timings[timings.length - 1]!.name, 'step 39', 'the newer half stays');
  assert.ok(
    hosts.some((host) => host.run === log.run),
    'the host line was written again after the cut',
  );
  assert.match(log.report({ repo: null, json: false, on: true, empty: '' }), /demo 1\.2\.3/);
});

test('the report: stats per repository and step, the last run in order; one repository; none; as JSON', () => {
  const dir = mkdtempSync(join(tmpdir(), 'quiver-timings-'));
  const path = join(dir, 'timings.jsonl');
  const log = timingsLog({ path: () => path, app: 'demo', version: '1.2.3', maxBytes: 1_000_000 });
  log.write([
    step(log.run, 'load', 4),
    step(log.run, 'load', 12),
    step(log.run, 'load', 2),
    step(log.run, 'other', 1, 'q'),
  ]);
  const text = log.report({ repo: null, json: false, on: false, empty: 'none' });
  assert.match(text, /^4 timings in .* \(timings are off now\)\n/);
  assert.match(text, /r     cli load   {2,}3 +4\.0 ms +12 ms +2\.0 ms/);
  assert.match(text, /the last run \(.*, r\), on .*demo 1\.2\.3\nits last 4 steps in order:/);
  assert.match(log.report({ repo: 'q', json: false, on: true, empty: 'none' }), /^1 timings in /);
  assert.equal(log.report({ repo: 'nope', json: false, on: true, empty: 'none for nope' }), 'none for nope');
  const json = JSON.parse(log.report({ repo: 'q', json: true, on: true, empty: '' }));
  assert.equal(json.timings.length, 1);
  assert.equal(json.hosts.length, 1);
});

test('timingStats: median, max and last per repository and step', () => {
  const stats = timingStats([step('x', 'a', 5), step('x', 'a', 1), step('x', 'a', 9), step('x', 'a', 3, 'q')]);
  assert.deepEqual(
    stats.map((stat) => [stat.repo, stat.count, stat.median, stat.max, stat.last]),
    [
      ['r', 3, 5, 9, 9],
      ['q', 1, 3, 3, 3],
    ],
  );
  assert.equal(roundMs(1.26), 1.3);
});
