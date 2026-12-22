// bun run app:smoke [-- --packed]: the app's scripted tour (src/main/smoke.ts, run by @quiver/desktop's
// runSmoke) on a fixture repository (test/fixtures/smokeRepo.ts), with its own settings and data.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runSmoke } from '@quiver/desktop/smoke';
import { APP } from '../src/shared/release.ts';
import { makeSmokeRepo } from '../test/fixtures/smokeRepo.ts';

const fixture = makeSmokeRepo();
const home = mkdtempSync(join(tmpdir(), 'sprig-smoke-home-'));
const data = mkdtempSync(join(tmpdir(), 'sprig-smoke-data-'));

await runSmoke({
  dir: resolve(import.meta.dirname, '..'),
  bundle: APP.bundle,
  outVar: 'SPRIG_SMOKE_OUT',
  env: { SPRIG_SMOKE: fixture.repo, SPRIG_HOME: home, SPRIG_APP_DATA: data },
  runs: [{ report: 'report.json' }],
  cleanup() {
    for (const dir of [home, data]) rmSync(dir, { recursive: true, force: true });
    fixture.cleanup();
  },
});
