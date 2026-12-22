// bun run app:smoke [-- --packed]: the desktop app's scripted tour (src/desktop/main/smoke.ts, run by
// @quiver/desktop's runSmoke) on a small repository. Twice, on the same data: the second run checks that the
// app reopens as the first left it.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runSmoke } from '@quiver/desktop/smoke';
import { APP } from '../src/desktop/shared/release.ts';
import { makeViewerRepo } from '../test/fixtures/viewerRepo.ts';

const repo = makeViewerRepo();
const data = mkdtempSync(join(tmpdir(), 'lens-app-data-'));

await runSmoke({
  dir: resolve(import.meta.dirname, '..'),
  bundle: APP.bundle,
  outVar: 'LENS_APP_SMOKE_OUT',
  env: { LENS_APP_SMOKE: repo, LENS_APP_DATA: data },
  runs: [{ report: 'report.json' }, { report: 'reopen.json', env: { LENS_APP_SMOKE_PHASE: 'reopen' } }],
  cleanup() {
    for (const dir of [repo, data]) rmSync(dir, { recursive: true, force: true });
  },
});
