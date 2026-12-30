// floorplan's pictures: the planner, from source, showing plan.html with an agent listening.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { openPage, shoot } from './browser.ts';

const CLI = join(import.meta.dirname, '../../floorplan/src/cli/cli.ts');

export async function floorplanShots(browser: Browser, repo: string, home: string): Promise<void> {
  const env = { ...process.env, FLOORPLAN_HOME: home };
  mkdirSync(join(repo, '.floorplan'), { recursive: true });
  copyFileSync(join(import.meta.dirname, 'plan.html'), join(repo, '.floorplan', 'share-list.html'));
  const opened = await Bun.$`bun ${CLI} open share-list --no-open`.cwd(repo).env(env).text();
  const url = opened.match(/http:\S+/)?.[0];
  if (!url) throw new Error(`floorplan didn't say where it is: ${opened}`);
  const listen = Bun.spawn(['bun', CLI, 'listen', 'share-list'], { cwd: repo, env, stdout: 'ignore' });
  try {
    const page = await openPage(browser);
    await page.goto(url);
    const plan = page.frameLocator('iframe');
    const show = (id: string, block: ScrollLogicalPosition) =>
      plan.locator(id).evaluate((element, block) => element.scrollIntoView({ block }), block);
    await page.getByText('Agent listening').waitFor();
    await plan.locator('label', { hasText: 'Read the list' }).click();
    await plan.locator('label', { hasText: 'Until you turn it off' }).click();
    await show('#who', 'start');
    await shoot(page, 'floorplan-questions');

    await page.locator('[data-part="build"]').click();
    await page.getByText('Build this plan?').waitFor();
    await shoot(page, 'floorplan-build');
    await page.keyboard.press('Escape');

    await show('#files', 'end');
    await plan.locator('td', { hasText: 'Deleting a list deletes its links' }).click();
    await page.getByText('New comment').waitFor();
    await page.keyboard.type('Also when the owner closes their account?');
    await shoot(page, 'floorplan-comment');
    await page.close();
  } finally {
    listen.kill();
    await Bun.$`bun ${CLI} stop`.cwd(repo).env(env).quiet().nothrow();
  }
}
