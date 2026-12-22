// Timings, for debugging slowness: each step an app records is one JSON line in the machine's timings file
// (~/.lens/timings.jsonl, ~/.floorplan/timings.jsonl), whatever the repository: the file is what the reader hands
// over to have the app's speed looked at. Each run's first line is about the machine, so runs from different
// machines compare. Past `maxBytes` the file is cut to its newer half: it's for the last runs, not a history.
// A failed write is ignored. When timings are on, and what a step is, stay the app's (its timings.ts).

import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { dirname } from 'node:path';

export interface Timing<Side extends string = string> {
  /** ISO time the step ended */
  at: string;
  /** The process that recorded it (its pid and start), so one run's steps read together */
  run: string;
  side: Side;
  name: string;
  ms: number;
  /** What the step worked on: files, a plan and its revision */
  detail?: string;
  /** The repository's folder name: one file holds every repository's runs */
  repo?: string;
}

/** What a run ran on: the first line of each run. `host[app]` is the app's version (`lens`, `floorplan`). */
export interface TimingHost {
  at: string;
  run: string;
  host: { os: string; arch: string; cpu: string; cores: number; memoryGb: number; bun: string } & Record<
    string,
    string | number
  >;
}

/** One step across the timings read: how often, and how long */
export interface TimingStat<Side extends string = string> {
  repo: string;
  side: Side;
  name: string;
  count: number;
  median: number;
  max: number;
  last: number;
  lastDetail: string | null;
}

/** How many of the last run's steps the report lists in order: a page left open polls for hours */
const LAST_RUN_STEPS = 40;

/** A step's ms, to a tenth */
export const roundMs = (ms: number): number => Math.round(ms * 10) / 10;

export interface TimingsLogOptions {
  /** The file: asked each time (a test moves the app's home) */
  path(): string;
  /** The app's name, as the host line keys its version */
  app: string;
  version: string;
  maxBytes: number;
}

export interface ReportOptions {
  /** Keep one repository's */
  repo: string | null;
  /** Print them as kept */
  json: boolean;
  /** Whether timings are on now: the report says when they're off */
  on: boolean;
  /** What to say when there are none */
  empty: string;
}

export interface TimingsLog<Side extends string> {
  /** This process's run */
  run: string;
  write(timings: Timing<Side>[]): void;
  read(): { timings: Timing<Side>[]; hosts: TimingHost[] };
  /** The `timings` command's report: each step's stats per repository, then the last run's machine and steps */
  report(options: ReportOptions): string;
  /** Forgets that this run's host line was written: for tests, which move the file under it */
  forget(): void;
}

export function timingsLog<Side extends string>(options: TimingsLogOptions): TimingsLog<Side> {
  const run = `${process.pid}@${new Date().toISOString()}`;
  /** The file this run's host line went to: again when that's another file, or it was cut or cleared */
  let hostWrittenTo: string | null = null;

  const hostLine = (): TimingHost => ({
    at: new Date().toISOString(),
    run,
    host: {
      os: `${platform()} ${release()}`,
      arch: arch(),
      cpu: cpus()[0]?.model.trim() ?? 'unknown',
      cores: cpus().length,
      memoryGb: Math.round(totalmem() / 2 ** 30),
      bun: process.versions.bun ?? 'none',
      [options.app]: options.version,
    },
  });

  const read = () => {
    const path = options.path();
    const timings: Timing<Side>[] = [];
    const hosts: TimingHost[] = [];
    if (!existsSync(path)) return { timings, hosts };
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      if (!line) continue;
      try {
        const entry = JSON.parse(line);
        if (typeof entry?.name === 'string' && typeof entry.ms === 'number') timings.push(entry);
        else if (entry?.host && typeof entry.run === 'string') hosts.push(entry);
      } catch {
        // a line cut by a crash mid-write
      }
    }
    return { timings, hosts };
  };

  return {
    run,
    read,
    forget: () => (hostWrittenTo = null),
    write(timings) {
      if (timings.length === 0) return;
      try {
        const path = options.path();
        mkdirSync(dirname(path), { recursive: true });
        const lines: (Timing<Side> | TimingHost)[] =
          hostWrittenTo === path && existsSync(path) ? timings : [hostLine(), ...timings];
        hostWrittenTo = path;
        appendFileSync(path, lines.map((line) => JSON.stringify(line) + '\n').join(''));
        if (statSync(path).size > options.maxBytes) {
          const kept = readFileSync(path, 'utf8').split('\n').filter(Boolean);
          writeFileSync(path, kept.slice(Math.floor(kept.length / 2)).join('\n') + '\n');
          // the run's host line may be in the half that went
          hostWrittenTo = null;
        }
      } catch {
        // a debugging aid never fails what it measures (a folder gone, a disk full)
      }
    },
    report({ repo, json, on, empty }) {
      const all = read();
      const timings = repo === null ? all.timings : all.timings.filter((timing) => timing.repo === repo);
      const runs = new Set(timings.map((timing) => timing.run));
      const hosts = all.hosts.filter((host) => runs.has(host.run));
      if (json) return JSON.stringify({ hosts, timings }, null, 2);
      if (timings.length === 0) return empty;
      const out = [`${timings.length} timings in ${options.path()}${on ? '' : ' (timings are off now)'}`, ''];
      out.push(
        ...table([
          ['repo', 'step', 'count', 'median', 'max', 'last', 'last detail'],
          ...timingStats(timings).map((stat) => [
            stat.repo,
            `${stat.side} ${stat.name}`,
            String(stat.count),
            ms(stat.median),
            ms(stat.max),
            ms(stat.last),
            stat.lastDetail ?? '',
          ]),
        ]),
      );
      const lastRun = timings[timings.length - 1]!.run;
      const steps = timings.filter((timing) => timing.run === lastRun).slice(-LAST_RUN_STEPS);
      const host = hosts.find((line) => line.run === lastRun)?.host;
      const machine = host
        ? `${host.os} ${host.arch}, ${host.cpu} (${host.cores} cores), ${host.memoryGb} GB, bun ${host.bun}, ${options.app} ${host[options.app]}`
        : 'machine not recorded';
      out.push('', `the last run (${lastRun}, ${steps[0]!.repo ?? 'no repository'}), on ${machine}`);
      out.push(`its last ${steps.length} steps in order:`, '');
      out.push(
        ...table(
          steps.map((timing) => [
            timing.at.slice(11, 23),
            `${timing.side} ${timing.name}`,
            ms(timing.ms),
            timing.detail ?? '',
          ]),
        ),
      );
      return out.join('\n');
    },
  };
}

/** Each step's stats, per repository (one repository's files aren't another's), in the order each first appears */
export function timingStats<Side extends string>(timings: Timing<Side>[]): TimingStat<Side>[] {
  const steps = new Map<string, Timing<Side>[]>();
  for (const timing of timings) {
    const key = `${timing.repo ?? ''} ${timing.side} ${timing.name}`;
    const list = steps.get(key);
    if (list) list.push(timing);
    else steps.set(key, [timing]);
  }
  return [...steps.values()].map((list) => {
    const sorted = list.map((timing) => timing.ms).sort((a, b) => a - b);
    const last = list[list.length - 1]!;
    return {
      repo: last.repo ?? '',
      side: last.side,
      name: last.name,
      count: list.length,
      median: sorted[Math.floor((sorted.length - 1) / 2)]!,
      max: sorted[sorted.length - 1]!,
      last: last.ms,
      lastDetail: last.detail ?? null,
    };
  });
}

const ms = (value: number): string => (value < 10 ? value.toFixed(1) : String(Math.round(value))) + ' ms';

/** Rows as columns; numbers line up on the right. */
function table(rows: string[][]): string[] {
  const widths = rows[0]!.map((_, column) => Math.max(...rows.map((row) => row[column]!.length)));
  return rows.map((row) =>
    row
      .map((cell, column) =>
        /^[\d.]+( ms)?$/.test(cell) ? cell.padStart(widths[column]!) : cell.padEnd(widths[column]!),
      )
      .join('  ')
      .trimEnd(),
  );
}
