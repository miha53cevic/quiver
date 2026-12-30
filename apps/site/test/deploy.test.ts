// Deploying, against a bare repository in a temp folder.
import { afterAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publish } from '../scripts/deploy.ts';

const root = mkdtempSync(join(tmpdir(), 'quiver-deploy-test-'));
const remote = join(root, 'origin.git');
const dist = join(root, 'dist');
const author = { name: 'Test', email: 'test@example.com' };
afterAll(() => rmSync(root, { recursive: true, force: true }));

const git = (...args: string[]) =>
  Bun.spawnSync(['git', `--git-dir=${remote}`, ...args])
    .stdout.toString()
    .trim();

test('website holds the built files alone, in one commit replaced by each deploy', () => {
  Bun.spawnSync(['git', 'init', '--quiet', '--bare', remote]);
  mkdirSync(dist);
  writeFileSync(join(dist, '.nojekyll'), '');
  writeFileSync(join(dist, 'index.html'), 'one');
  writeFileSync(join(dist, 'old.webp'), 'old');

  publish({ dist, remote, author, message: 'site: dry', dryRun: true });
  assert.equal(git('branch', '--list'), '', 'a dry run pushes nothing');

  publish({ dist, remote, author, message: 'site: one' });
  rmSync(join(dist, 'old.webp'));
  writeFileSync(join(dist, 'index.html'), 'two');
  publish({ dist, remote, author, message: 'site: two' });

  assert.equal(git('log', '--format=%s', 'website'), 'site: two');
  assert.equal(git('ls-tree', '--name-only', 'website'), '.nojekyll\nindex.html');
  assert.equal(git('show', 'website:index.html'), 'two');
});

test('a push that fails says so', () => {
  assert.throws(() => publish({ dist, remote: join(root, 'nowhere.git'), author, message: 'site' }), /git push/);
});
