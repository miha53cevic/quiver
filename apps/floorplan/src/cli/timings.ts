// Timings, for debugging slowness (@quiver/timings keeps the file, as it does lens's): the CLI, the
// server, the page and the plan's SDK each record how long their steps took in the machine's
// ~/.floorplan/timings.jsonl. `floorplan timings` reads them back. On unless settings.json says
// `"timings": false`.
// Sides: `cli` and `server` (`record`/`timed` here), `page` (page/timings.ts, batched to POST /api/timings)
// and `plan` (the SDK posts {type:'timing'} to the page, which forwards it). A new step worth watching is a
// `record`/`timed`/`addTiming`.
import { basename, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { roundMs, timingsLog, type Timing as SharedTiming, type TimingHost } from '@quiver/timings';
import { plannerHome, readSettings } from './settings.ts';
import pkg from '../../package.json' with { type: 'json' };

/** Who recorded a step: the command, the server, the planner page, or the SDK in a plan's frame */
export type TimingSide = 'cli' | 'server' | 'page' | 'plan';
export const TIMING_SIDES: TimingSide[] = ['cli', 'server', 'page', 'plan'];

export type Timing = SharedTiming<TimingSide>;
export type { TimingHost };

export const timingsPath = (): string => join(plannerHome(), 'timings.jsonl');

// past 1 MB the file is cut to its newer half: it's for the last runs, not a history
const log = timingsLog<TimingSide>({ path: timingsPath, app: 'floorplan', version: pkg.version, maxBytes: 1_000_000 });
/** Whether timings are on, read once per process (the server's lasts its life) */
let on: boolean | null = null;

const timingsOn = (): boolean => (on ??= readSettings().timings);

/** Forgets what this process read and wrote: for tests, which change the settings under it. */
export function resetTimings(): void {
  on = null;
  log.forget();
}

/** Records a step that took `ms`, for the repository at `root`; nothing when timings are off. */
export function record(root: string | null, side: TimingSide, name: string, ms: number, detail?: string): void {
  if (!timingsOn()) return;
  const timing: Timing = { at: new Date().toISOString(), run: log.run, side, name, ms: roundMs(ms) };
  if (detail) timing.detail = detail;
  if (root) timing.repo = basename(root);
  log.write([timing]);
}

/** Records steps the page posted (its own, and its plan's), as they came. */
export function recordAll(
  root: string,
  timings: { side: TimingSide; name: string; ms: number; detail?: string }[],
): void {
  if (!timingsOn() || timings.length === 0) return;
  const at = new Date().toISOString();
  const repo = basename(root);
  log.write(
    timings.map(({ side, name, ms, detail }) => ({
      at,
      run: log.run,
      side,
      name,
      ms: roundMs(ms),
      ...(detail && { detail }),
      repo,
    })),
  );
}

/**
 * Runs `work` and records how long it took (until its promise settles, when it returns one). The
 * detail is asked only when the step is recorded, and may read what the step returned.
 */
export function timed<T>(
  root: string | null,
  side: TimingSide,
  name: string,
  work: () => T,
  detail?: (result: Awaited<T> | undefined) => string,
): T {
  if (!timingsOn()) return work();
  const start = performance.now();
  const done = (result?: Awaited<T>) => record(root, side, name, performance.now() - start, detail?.(result));
  const result = work();
  if (result instanceof Promise) {
    result.then(done, () => done());
    return result;
  }
  done(result as Awaited<T>);
  return result;
}

export const readTimings = () => log.read();

/**
 * `floorplan timings`: each step's count, median, max and last, per repository, then the last run's
 * machine and its steps in order. `repo` keeps one repository's; `json` prints them as kept.
 */
export function timingsReport(repo: string | null, json: boolean): string {
  const empty = timingsOn()
    ? `No timings yet${repo === null ? '' : ` for ${repo}`}: open a plan.`
    : 'No timings: they are off ("timings": false in ~/.floorplan/settings.json).';
  return log.report({ repo, json, on: timingsOn(), empty });
}
