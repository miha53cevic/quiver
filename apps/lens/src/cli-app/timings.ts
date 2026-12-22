import { basename, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import manifest from '../../package.json' with { type: 'json' };
import { roundMs, timingsLog, timingStats, type Timing as SharedTiming, type TimingHost } from '@quiver/timings';
import { lensHome } from './summary/settings.ts';

// Timings, for debugging slowness (@quiver/timings keeps the file): with the `timings` switch on (the
// config, or the viewer's ⋯), the CLI, the server and the viewer each record how long their steps took in
// the machine's ~/.lens/timings.jsonl. `lens timings` reads them back. Off, nothing is written and a step
// costs one check.

export type TimingSide = 'cli' | 'server' | 'viewer';
export type Timing = SharedTiming<TimingSide>;
export type { TimingHost };

export function timingsPath(): string {
  return join(lensHome(), 'timings.jsonl');
}
/** What waits before the analysis says whether timings are on: a start's steps are a dozen */
const PENDING_MAX = 200;
// past 10 MB the file is cut to its newer half: it's for the last runs of every repository
const log = timingsLog<TimingSide>({ path: timingsPath, app: 'lens', version: manifest.version, maxBytes: 10_000_000 });
/** The repository steps are recorded for while timings are on (its folder name), else null */
let sink: string | null = null;
/**
 * The steps recorded before anything said whether timings are on (the CLI's start, before its
 * analysis has read the settings): written once `setTimings` turns them on, else dropped.
 */
let pending: Timing[] | null = [];

/** Timings on or off for the repository at `root`, from the analysis's switch (timingsOn). */
export function setTimings(root: string, on: boolean): void {
  sink = on ? basename(root) : null;
  if (pending && sink !== null) log.write(pending.map((timing) => ({ ...timing, repo: sink! })));
  pending = null;
}

/** Records a step that took `ms`; nothing when timings are off. */
export function record(side: TimingSide, name: string, ms: number, detail?: string): void {
  if (sink === null && pending === null) return;
  const timing: Timing = { at: new Date().toISOString(), run: log.run, side, name, ms: roundMs(ms) };
  if (detail) timing.detail = detail;
  if (sink !== null) log.write([{ ...timing, repo: sink }]);
  else if (pending && pending.length < PENDING_MAX) pending.push(timing);
}

/**
 * Runs `work` and records how long it took (until its promise settles, when it returns one). The
 * detail is asked only when the step is recorded.
 */
export function timed<T>(side: TimingSide, name: string, work: () => T, detail?: () => string): T {
  if (sink === null && pending === null) return work();
  const start = performance.now();
  const done = () => record(side, name, performance.now() - start, detail?.());
  const result = work();
  if (result instanceof Promise) {
    result.then(done, done);
    return result;
  }
  done();
  return result;
}

/** Since this process started: the CLI's "ready" */
export function sinceStart(): number {
  return performance.now();
}

export const readTimings = () => log.read();

export { timingStats };

/**
 * `lens timings`: each step's count, median, max and last, per repository, then the last run's
 * machine and its steps in order. `--repo <name>` keeps one repository's; `--json` prints them as kept.
 */
export function runTimings(args: string[], json: boolean, timingsSwitch: boolean): void {
  const repoAt = args.indexOf('--repo');
  const repo = repoAt === -1 ? null : (args[repoAt + 1] ?? null);
  if (repoAt !== -1 && repo === null) throw new Error('--repo needs a repository name');
  const empty = timingsSwitch
    ? 'no timings yet' + (repo === null ? '' : ' for ' + repo) + ': open or refresh a review'
    : 'no timings: turn them on in the viewer (⋯ → Timings) or with "timings": true in .lens.json';
  console.log(log.report({ repo, json, on: timingsSwitch, empty }));
}
