// lens's pictures: its viewer, from source, on pantry's change. The review and the answer an agent would write are
// written here, and go through `lens review submit` and `lens ask reply` as an agent's do, so lens checks every line
// they name.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { openPage, shoot } from './browser.ts';

const CLI = join(import.meta.dirname, '../../lens/src/cli-app/cli.ts');
const DIFF = 'main...feat/share-list';

const nothing = { concerns: [], breaks: [] };
const REVIEW = {
  overview: {
    title: 'Share a list by link',
    what: "A list's owner can make a link that opens it, read-only, for anyone who has it. The link is meant to last a week.\n\nDeleting a list now deletes its links too.",
  },
  units: {
    'src/lists.ts#deleteList': nothing,
    "src/routes.ts#router.post('/lists/:id/share')": nothing,
    "src/routes.ts#router.get('/shared/:token')": nothing,
    'src/share.ts#WEEK': nothing,
    'src/share.ts#Share': nothing,
    'src/share.ts#shareList': nothing,
    'src/share.ts#openShare': {
      breaks: [],
      concerns: [
        {
          kind: 'bug',
          line: 'N27',
          text: 'A link opened after a week still shows the list: `expires` is stored but never read. Fix: return null here when `share.expires < Date.now()` too.',
        },
      ],
    },
  },
};
const QUESTION = 'Who can open a share link?';
const ANSWER =
  'Anyone who has it. `GET /shared/:token` never asks who is signed in [src/routes.ts:23], and the token is the only thing it looks up [src/share.ts:26].\n\nThey get the name and the items, not the owner [src/routes.ts:26].';

export async function lensShots(browser: Browser, repo: string, home: string): Promise<void> {
  const env = { ...process.env, LENS_HOME: home };
  const lens = (...args: string[]) => Bun.$`bun ${CLI} ${args}`.cwd(repo).env(env).quiet();
  await lens('review', 'prepare', DIFF);
  const reviews = join('.lens', 'review');
  const bundle = join(reviews, readdirSync(join(repo, reviews))[0]!);
  await Bun.write(join(repo, bundle, 'result.json'), JSON.stringify(REVIEW));
  const submitted = await lens('review', 'submit', bundle).text();
  if (!submitted.includes('accepted 7 units')) throw new Error(`lens didn't take the whole review:\n${submitted}`);

  const viewer = Bun.spawn(['bun', CLI, 'diff', DIFF, '--no-open'], { cwd: repo, env, stdout: 'pipe' });
  try {
    const page = await openPage(browser);
    await page.goto(await addressOf(viewer.stdout));
    const open = (file: string) => page.locator('[data-part="file"]', { hasText: file }).click();
    await page.getByRole('button', { name: 'Close the review' }).click();
    await open('routes.ts');
    await shoot(page, 'lens-folded');

    // unified from here: side by side, a new file is half empty
    await page.keyboard.press('l');
    await open('share.ts');
    await page.locator('[data-part="line-note"]').evaluate((note) => note.scrollIntoView({ block: 'center' }));
    await shoot(page, 'lens-review');

    await page.getByRole('button', { name: 'Ask your agent' }).click();
    const listen = Bun.spawn(['bun', CLI, 'ask', 'listen'], { cwd: repo, env, stdout: 'pipe' });
    await page.getByText('agent listening').waitFor();
    await page.getByPlaceholder(/^Ask about/).fill(QUESTION);
    await page.keyboard.press('Enter');
    const id = (await new Response(listen.stdout).text()).match(/lens ask reply (\S+)/)?.[1];
    if (!id) throw new Error("lens's question never reached the agent");
    const answer = join(repo, '.lens', 'answer.md');
    await Bun.write(answer, ANSWER);
    await lens('ask', 'reply', id, answer);
    await page.getByText('3 sources').waitFor();
    await shoot(page, 'lens-ask');
    await page.close();
  } finally {
    viewer.kill();
    await viewer.exited;
  }
}

/** The address the viewer prints once it's up. */
async function addressOf(stdout: ReadableStream<Uint8Array<ArrayBuffer>>): Promise<string> {
  let said = '';
  const reader = stdout.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    said += value ?? '';
    const url = said.match(/http:\/\/[^\s/]+/)?.[0];
    if (url) {
      reader.releaseLock();
      return url;
    }
    if (done) throw new Error(`lens stopped before its viewer was up: ${said}`);
  }
}
