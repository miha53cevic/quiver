// `bun run deploy [--dry-run]`: tests the site, builds it, and puts the build on the `website` branch, which GitHub
// Pages serves. The branch holds the built files alone, in one commit replaced each time, so old pictures don't pile up
// in git. The commit is made in a temp folder: neither this checkout nor any other branch is touched.
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, DIST } from '../src/build.ts';
import { SITE_URL } from '../src/page/content.ts';

export const BRANCH = 'website';
const SITE = join(import.meta.dirname, '..');

function git(cwd: string, ...args: string[]): string {
  const { exitCode, stdout, stderr } = Bun.spawnSync(['git', ...args], { cwd });
  if (exitCode !== 0) throw new Error(`git ${args[0]}: ${stderr.toString().trim()}`);
  return stdout.toString().trim();
}

interface Publish {
  /** The built files */
  dist: string;
  /** The repository to push to: an address or a path */
  remote: string;
  message: string;
  author: { name: string; email: string };
  /** Makes the commit and stops there */
  dryRun?: boolean;
}

/** Replaces `website` on the remote with one commit of the built files. */
export function publish({ dist, remote, message, author, dryRun = false }: Publish): void {
  const dir = mkdtempSync(join(tmpdir(), 'quiver-site-'));
  try {
    cpSync(dist, dir, { recursive: true });
    git(dir, 'init', '--quiet', '--initial-branch', BRANCH);
    git(dir, 'add', '--all', '--force');
    const as = ['-c', `user.name=${author.name}`, '-c', `user.email=${author.email}`, '-c', 'commit.gpgsign=false'];
    git(dir, ...as, 'commit', '--quiet', '--message', message);
    if (!dryRun) git(dir, 'push', '--quiet', '--force', remote, `${BRANCH}:${BRANCH}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const dryRun = process.argv.includes('--dry-run');
  try {
    // what's live is always in git: the page, and the packages it's made of
    const changed = git(SITE, 'status', '--porcelain', '--', '.', '../../packages');
    if (changed) throw new Error(`commit these first:\n${changed}`);
    if (Bun.spawnSync(['bun', 'run', 'test'], { cwd: SITE, stdio: ['ignore', 'inherit', 'inherit'] }).exitCode !== 0)
      throw new Error('the tests failed');
    await build();
    publish({
      dist: DIST,
      remote: git(SITE, 'remote', 'get-url', 'origin'),
      message: `site: ${git(SITE, 'rev-parse', '--short', 'HEAD')}`,
      author: { name: git(SITE, 'config', 'user.name'), email: git(SITE, 'config', 'user.email') },
      dryRun,
    });
    console.log(
      dryRun
        ? `deploy: a dry run, nothing pushed. The build is in ${DIST}`
        : `deploy: pushed to ${BRANCH}. ${SITE_URL} shows it in a minute or two`,
    );
  } catch (error) {
    console.error(`deploy: ${(error as Error).message}`);
    process.exit(1);
  }
}
