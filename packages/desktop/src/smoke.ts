// bun run app:smoke [-- --packed]: a desktop app's scripted tour, run from outside. The app sees where it is on
// the tour, and where its pictures and its report go, in its environment, runs its own steps (its smoke.ts),
// writes a report and quits; this prints each report and saves the pictures in dist/smoke. From the checkout by
// default, as `electron-forge start` runs it; --packed tours the app `bun run app:dist` made. It opens the app's
// window on screen.

import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { api } from '@electron-forge/core';

export interface SmokeRun {
  /** The report the run writes in the pictures' folder */
  report: string;
  /** Set for this run and those after it (lens's reopen phase) */
  env?: Record<string, string>;
}

export interface Smoke {
  /** The app's folder */
  dir: string;
  /** Its bundle's name (forge.config.ts): release/<bundle>-<platform>-<arch> */
  bundle: string;
  /** The variable that names the pictures' folder */
  outVar: string;
  /** What the app reads to know it's on the tour: the fixture repository, its own data and settings */
  env: Record<string, string>;
  /** One run, or several on the same data, each only after the one before passed */
  runs: SmokeRun[];
  /** Removed at the end, pass or fail */
  cleanup(): void;
}

/** The packed app's executable on this machine; an error when nothing was packed. */
export function packedApp(dir: string, bundle: string): string {
  const folder = join(dir, 'release', `${bundle}-${process.platform}-${process.arch}`);
  const app =
    process.platform === 'darwin'
      ? join(folder, `${bundle}.app`, 'Contents', 'MacOS', bundle)
      : join(folder, `${bundle}.exe`);
  if (!existsSync(app)) throw new Error('no packed app in release/: run `bun run app:dist` first');
  return app;
}

/** Runs the tour and exits: 0 when every run's report says ok. */
export async function runSmoke(smoke: Smoke, argv = process.argv): Promise<never> {
  const packed = argv.includes('--packed');
  // the runs write here: each start bundles the app into dist/ afresh, which would take an earlier run's
  // pictures with it. They're copied to dist/smoke at the end.
  const shots = mkdtempSync(join(tmpdir(), 'quiver-smoke-'));
  Object.assign(process.env, smoke.env, { [smoke.outVar]: shots });
  // a shell inside an Electron app (an editor's terminal, its agent) may carry this: it would make the packed
  // app start as plain Node instead of as the app (Forge's start drops it itself)
  delete process.env.ELECTRON_RUN_AS_NODE;

  const tour = async (report: string): Promise<boolean> => {
    const app = packed
      ? spawn(packedApp(smoke.dir, smoke.bundle), [], { cwd: smoke.dir, stdio: 'inherit' })
      : await api.start({ dir: smoke.dir, interactive: false });
    await new Promise((done) => app.on('close', done));
    const file = join(shots, report);
    if (!existsSync(file)) throw new Error("the app left no report: it didn't start");
    const result = JSON.parse(readFileSync(file, 'utf8')) as { ok: boolean };
    console.log(JSON.stringify(result, null, 2));
    return result.ok === true;
  };

  let ok = true;
  try {
    for (const run of smoke.runs) {
      Object.assign(process.env, run.env);
      ok = await tour(run.report);
      if (!ok) break;
    }
  } catch (error) {
    ok = false;
    console.error(error instanceof Error ? error.message : error);
  } finally {
    const out = join(smoke.dir, 'dist', 'smoke');
    rmSync(out, { recursive: true, force: true });
    cpSync(shots, out, { recursive: true });
    console.log(`pictures of each step: ${out}`);
    rmSync(shots, { recursive: true, force: true });
    smoke.cleanup();
  }
  process.exit(ok ? 0 : 1);
}
