// The project every picture shows: pantry, a made-up shopping list app, with one change that goes through all three
// apps (share a list by link), and around it the branches, worktree and stash sprig is about. Built from nothing in a
// temp folder, with its own bare origin. The change has a real bug, which the review in lens.ts finds: openShare never
// reads `expires`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Makes pantry (and pantry-search, its worktree) in `root`, on feat/share-list; its folder. */
export function makeDemo(root: string): string {
  const repo = join(root, 'pantry');
  const search = join(root, 'pantry-search');
  // each git call is 40 minutes after the last, ending a few days ago
  let clock = Math.floor(Date.now() / 1000) - 5 * 86400;
  const git = (cwd: string, ...args: string[]) => {
    clock += 2400;
    execFileSync('git', args, {
      cwd,
      stdio: 'pipe',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Demo',
        GIT_AUTHOR_EMAIL: 'demo@example.com',
        GIT_COMMITTER_NAME: 'Demo',
        GIT_COMMITTER_EMAIL: 'demo@example.com',
        GIT_AUTHOR_DATE: `${clock} +0000`,
        GIT_COMMITTER_DATE: `${clock} +0000`,
        GIT_CONFIG_GLOBAL: '/dev/null',
      },
    });
  };
  const write = (files: Record<string, string>, cwd = repo) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
  };
  const commit = (message: string, files: Record<string, string>, cwd = repo) => {
    write(files, cwd);
    git(cwd, 'add', '-A');
    git(cwd, 'commit', '-qm', message);
  };

  git(root, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
  git(root, 'clone', '-q', 'origin.git', repo);
  git(repo, 'checkout', '-qb', 'main');
  commit('chore: start pantry', {
    'README.md': '# pantry\n\nA shopping list for the whole house.\n',
    '.gitignore': '.lens\n.floorplan\n',
    'package.json': '{ "name": "pantry", "type": "module" }\n',
  });
  const lists0 = `import { db } from './db';
import { log } from './log';

export interface List {
  id: string;
  owner: string;
  name: string;
  items: Item[];
}

export interface Item {
  name: string;
  amount: string;
  done: boolean;
}

export async function getList(id: string, user: string): Promise<List | null> {
  const list = await db.lists.find(id);
  if (!list) return null;
  if (list.owner !== user) return null;
  return list;
}

export async function deleteList(id: string, user: string): Promise<void> {
  const list = await getList(id, user);
  if (!list) return;
  await db.lists.remove(id);
  log.info('list deleted', { id });
}
`;
  commit('feat: lists and their items', {
    'src/lists.ts': lists0,
    'src/db.ts': `import { open } from './store';\n\nexport const db = open('pantry');\n`,
    'src/log.ts': `export const log = console;\n`,
    'src/store.ts': `export function open(name: string): any {\n  return { name };\n}\n`,
  });
  commit('feat: tick items off', {
    'src/tick.ts': `import type { List } from './lists';\n\nexport function tick(list: List, name: string): List {\n  return { ...list, items: list.items.map((item) => (item.name === name ? { ...item, done: !item.done } : item)) };\n}\n`,
  });
  const routes0 = `import { getList, deleteList } from './lists';
import { currentUser } from './session';
import { router } from './router';

router.get('/lists/:id', async (req, res) => {
  const list = await getList(req.params.id, currentUser(req));
  if (!list) return res.status(404).end();
  res.json(list);
});

router.delete('/lists/:id', async (req, res) => {
  await deleteList(req.params.id, currentUser(req));
  res.status(204).end();
});
`;
  commit('feat: routes for lists', {
    'src/routes.ts': routes0,
    'src/router.ts': `export const router: any = {};\n`,
    'src/session.ts': `export const currentUser = (req: any): string => req.session.user;\n`,
  });
  git(repo, 'push', '-qu', 'origin', 'main');
  git(repo, 'remote', 'set-head', 'origin', 'main');
  // merged and deleted on origin
  git(repo, 'checkout', '-qb', 'feat/sort-by-aisle');
  commit('feat: sort items by aisle', {
    'src/aisles.ts': `export const AISLES = ['fruit', 'bread', 'dairy', 'frozen'];\n`,
  });
  git(repo, 'push', '-qu', 'origin', 'feat/sort-by-aisle');
  git(repo, 'checkout', '-q', 'main');
  commit('fix: empty lists keep their name', {
    'src/names.ts': `export const nameOf = (name: string) => name.trim() || 'Untitled list';\n`,
  });
  git(repo, 'merge', '-q', '--no-ff', '-m', "Merge branch 'feat/sort-by-aisle'", 'feat/sort-by-aisle');
  git(repo, 'push', '-q', 'origin', 'main', ':feat/sort-by-aisle');
  // gone, never merged
  git(repo, 'checkout', '-qb', 'try/barcode-scanner');
  commit('wip: scan a barcode', { 'src/scan.ts': `export const scan = () => null;\n` });
  git(repo, 'push', '-qu', 'origin', 'try/barcode-scanner');
  git(repo, 'push', '-q', 'origin', ':try/barcode-scanner');
  // the change
  git(repo, 'checkout', '-q', 'main');
  git(repo, 'checkout', '-qb', 'feat/share-list');
  commit('feat: a share link for a list', {
    'src/share.ts': `import { randomBytes } from 'node:crypto';
import { db } from './db';
import { log } from './log';
import { getList, type List } from './lists';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export interface Share {
  token: string;
  listId: string;
  expires: number;
}

/** Makes a link that opens one list, read-only, for a week. */
export async function shareList(id: string, user: string): Promise<Share | null> {
  const list = await getList(id, user);
  if (!list) return null;
  const share = { token: randomBytes(16).toString('hex'), listId: id, expires: Date.now() + WEEK };
  await db.shares.insert(share);
  log.info('list shared', { id });
  return share;
}

/** The list a link opens, or null once it no longer works. */
export async function openShare(token: string): Promise<List | null> {
  const share = await db.shares.find(token);
  if (!share) return null;
  return db.lists.find(share.listId);
}
`,
  });
  git(repo, 'push', '-qu', 'origin', 'feat/share-list');
  commit('feat: routes for share links', {
    'src/routes.ts':
      routes0.replace(
        `import { router } from './router';\n`,
        `import { router } from './router';\nimport { openShare, shareList } from './share';\n`,
      ) +
      `
router.post('/lists/:id/share', async (req, res) => {
  const share = await shareList(req.params.id, currentUser(req));
  if (!share) return res.status(404).end();
  res.json({ url: '/shared/' + share.token, expires: share.expires });
});

router.get('/shared/:token', async (req, res) => {
  const list = await openShare(req.params.token);
  if (!list) return res.status(404).end();
  res.json({ name: list.name, items: list.items });
});
`,
  });
  commit('feat: deleting a list deletes its links', {
    'src/lists.ts': lists0.replace(
      `  await db.lists.remove(id);\n`,
      `  await db.shares.removeWhere({ listId: id });\n  await db.lists.remove(id);\n`,
    ),
  });
  // stacked on it
  git(repo, 'checkout', '-qb', 'feat/share-page');
  commit('feat: the page a shared list opens', {
    'src/SharedList.tsx': `export function SharedList() {\n  return null;\n}\n`,
  });
  git(repo, 'push', '-qu', 'origin', 'feat/share-page');
  git(repo, 'checkout', '-q', 'main');
  commit('docs: how to run pantry', {
    'README.md': '# pantry\n\nA shopping list for the whole house.\n\nRun it with `bun start`.\n',
  });
  git(repo, 'push', '-q', 'origin', 'main');
  git(repo, 'worktree', 'add', '-q', '-b', 'agent/faster-search', search, 'main');
  commit(
    'perf: search from an index',
    { 'src/search.ts': `export const index = new Map<string, string[]>();\n` },
    search,
  );
  write(
    {
      'src/search.ts': `export const index = new Map<string, string[]>();\n\nexport const find = (word: string) => index.get(word) ?? [];\n`,
    },
    search,
  );
  write({ 'src/names.ts': `export const nameOf = (n: string) => n.trim() || 'New list';\n` });
  git(repo, 'stash', 'push', '-qm', 'shorter default name');
  git(repo, 'checkout', '-q', 'feat/share-list');
  write({ 'notes.md': '- try the link in a private window\n' });
  return repo;
}
