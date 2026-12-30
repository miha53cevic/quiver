// `bun run shots [floorplan] [lens] [sprig]`: takes the page's pictures again (all of them, or an app's), from the apps
// as they are in this checkout, on a made-up project (demo.ts). Then share.png, what a shared link shows: the built
// page's title. No window opens, and nothing outside a temp folder and pictures/ is written.
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Browser } from 'playwright-core';
import { build, DIST, PICTURES } from '../src/build.ts';
import { openBrowser } from './browser.ts';
import { makeDemo } from './demo.ts';
import { floorplanShots } from './floorplan.ts';
import { lensShots } from './lens.ts';
import { sprigShots } from './sprig.ts';

const APPS = { floorplan: floorplanShots, lens: lensShots, sprig: sprigShots };
type App = keyof typeof APPS;
const all = Object.keys(APPS) as App[];

async function shareShot(browser: Browser): Promise<void> {
  await build();
  // 1200 × 630, the size a link's preview is cut to, the page a quarter larger: it's looked at small
  const page = await browser.newPage({ viewport: { width: 960, height: 504 }, deviceScaleFactor: 1.25 });
  await page.goto(pathToFileURL(join(DIST, 'index.html')).href);
  await page.addStyleTag({ content: 'section, footer { display: none }' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(PICTURES, 'share.png') });
  console.log('  share');
}

const asked = process.argv.slice(2);
const unknown = asked.find((name) => !all.includes(name as App));
if (unknown) {
  console.error(`shots: no app called ${unknown} (${all.join(', ')})`);
  process.exit(1);
}
// realpath: macOS's temp folder is a link, and the apps compare paths whole
const root = realpathSync(mkdtempSync(join(tmpdir(), 'quiver-shots-')));
let failed = false;
try {
  const browser = await openBrowser();
  const repo = makeDemo(root);
  for (const app of asked.length ? (asked as App[]) : all) {
    console.log(app);
    const home = join(root, `${app}-home`);
    mkdirSync(home);
    await APPS[app](browser, repo, home);
  }
  await shareShot(browser);
  await browser.close();
} catch (error) {
  failed = true;
  console.error(`shots: ${(error as Error).message}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
// said outright: an app that failed half way may have left a timer or a process holding this one open
process.exit(failed ? 1 : 0);
