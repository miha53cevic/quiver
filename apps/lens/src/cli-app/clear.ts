import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { buildProgressReader } from './review/progress.ts';
import { WORKTREES_DIR } from './review/store.ts';
import { NOTES_DIR, readStoredNotes } from './notes/store.ts';
import { countMarks, MARKS_DIR, readStoredMarks } from './marks/store.ts';
import { countText } from './text.ts';
import { REPO_VIEW_FILE } from './repoView.ts';
import { readTimings, timingsPath } from './timings.ts';
import { toPosix } from './paths.ts';
import {
  clearKinds as clearAll,
  describeKinds as describeAll,
  type ClearKind as SharedKind,
  type ClearKindInfo,
  type ClearPlan,
  type ClearScope,
} from '@quiver/ui/clear.ts';

// What lens keeps on disk that the reader can clear: one entry per kind in CLEAR_KINDS (@quiver/ui's
// clear.ts says what a kind is). The viewer's dialog and `lens clear` both list them, so a new kind is
// one more entry here and shows up in both. Settings aren't data: nothing here touches them.

export interface ClearContext {
  /** The repository: .lens/ is here */
  root: string;
  /** The open review's key, which the agent's review is kept under; null when there is none (paths mode) */
  key: string | null;
  /** The open review's key, which its notes and marks are kept under; null when none is open (`lens clear` alone) */
  reviewKey: string | null;
}

type ClearKind = SharedKind<ClearContext>;

const REVIEW_DIR = join('.lens', 'review');
/** Where lens kept the agent's reviews before they were called reviews: nothing reads it, only Clear's "all" removes it */
const OLD_REVIEW_DIR = join('.lens', 'summary');

/** A folder name readdir gave, or a key lens made: never a path that leaves .lens/review */
function isFolderName(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && basename(name) === name && !name.includes('\\');
}

function reviewFolders(at: ClearContext, scope: ClearScope): string[] {
  const dir = join(at.root, REVIEW_DIR);
  if (!existsSync(dir)) return [];
  const folders = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isFolderName(entry.name))
    .map((entry) => entry.name)
    .sort();
  return scope === 'all' ? folders : folders.filter((name) => name === at.key);
}

/** The old folder's reviews, for "all" only */
function oldReviews(at: ClearContext, scope: ClearScope): string[] {
  const dir = join(at.root, OLD_REVIEW_DIR);
  if (scope !== 'all' || !existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isFolderName(entry.name))
    .map((entry) => entry.name);
}

function planOf(folders: string[], old: string[]): ClearPlan {
  return {
    count: folders.length + old.length,
    paths: [...folders.map((name) => '.lens/review/' + name + '/'), ...(old.length > 0 ? ['.lens/summary/'] : [])],
  };
}

/** Each agent review, its previews and the agent's task bundle: all of .lens/review/<key>/. */
const reviews: ClearKind = {
  id: 'reviews',
  label: 'Agent reviews',
  unit: ['review', 'reviews'],
  scopes: (at) => (at.key ? ['this', 'all'] : ['all']),
  describe: (at, scope) => planOf(reviewFolders(at, scope), oldReviews(at, scope)),
  clear(at, scope) {
    const folders = reviewFolders(at, scope);
    const old = oldReviews(at, scope);
    // a preview being served can hold its file open for a moment on Windows
    for (const name of folders)
      rmSync(join(at.root, REVIEW_DIR, name), { recursive: true, force: true, maxRetries: 3 });
    if (old.length > 0) rmSync(join(at.root, OLD_REVIEW_DIR), { recursive: true, force: true, maxRetries: 3 });
    return planOf(folders, old);
  },
  // an agent that left its run unfinished still shows as running: clearing is how to drop it, so it's said, not refused
  warning(at) {
    const progress = at.key ? buildProgressReader(at.root, at.key)() : null;
    if (!progress) return null;
    return `The agent's review of this diff is under way (${progress.done} of ${progress.total} changes): clearing removes its task bundle.`;
  },
};

/** A review's own file in `dir` (.lens/notes/, .lens/marks/), or every review's: their keys */
function reviewFiles(at: ClearContext, scope: ClearScope, dir: string): string[] {
  const folder = join(at.root, dir);
  if (!existsSync(folder)) return [];
  const reviews = readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name.slice(0, -'.json'.length))
    .filter(isFolderName)
    .sort();
  return scope === 'all' ? reviews : reviews.filter((review) => review === at.reviewKey);
}

/** A kind kept in one file per review: "this" is the open review's, "all" every review's. */
function perReview(
  base: Pick<ClearKind, 'id' | 'label' | 'unit'>,
  dir: string,
  count: (root: string, review: string) => number,
): ClearKind {
  function plan(at: ClearContext, scope: ClearScope): ClearPlan {
    const reviews = reviewFiles(at, scope, dir);
    return {
      count: reviews.reduce((sum, review) => sum + count(at.root, review), 0),
      paths: reviews.map((review) => dir + '/' + review + '.json'),
    };
  }
  return {
    ...base,
    scopes: (at) => (at.reviewKey ? ['this', 'all'] : ['all']),
    describe: plan,
    clear(at, scope) {
      const cleared = plan(at, scope);
      for (const path of cleared.paths) rmSync(join(at.root, path), { force: true });
      return cleared;
    },
  };
}

/** The reader's notes on the code, one file per review. */
const notes = perReview(
  { id: 'notes', label: 'Notes', unit: ['note', 'notes'] },
  NOTES_DIR,
  (root, review) => readStoredNotes(root, review).length,
);

/** The reader's viewed marks and verdicts on the agent's findings, one file per review. */
const marks = perReview(
  { id: 'marks', label: 'Viewed and concern marks', unit: ['mark', 'marks'] },
  MARKS_DIR,
  (root, review) => countMarks(readStoredMarks(root, review)),
);

/** How long lens's steps took, while timings were on: one file for the machine, every repository's. */
const timings: ClearKind = {
  id: 'timings',
  label: 'Timings',
  unit: ['timing', 'timings'],
  scopes: () => ['all'],
  describe() {
    const count = readTimings().timings.length;
    return { count, paths: count > 0 ? [toPosix(timingsPath())] : [] };
  },
  clear(at) {
    const plan = timings.describe(at, 'all');
    rmSync(timingsPath(), { force: true });
    return plan;
  },
};

function worktreeFolders(at: ClearContext): string[] {
  const dir = join(at.root, '.lens', WORKTREES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isFolderName(entry.name))
    .map((entry) => entry.name)
    .sort();
}

const worktreePlan = (folders: string[]): ClearPlan => ({
  count: folders.length,
  paths: folders.map((name) => `.lens/${WORKTREES_DIR}/${name}/`),
});

/**
 * The worktrees lens made for reviews that end at a commit not checked out (reviewWorktree), in
 * the main worktree's .lens/worktrees/. Only those: never a worktree the reader made.
 */
const worktrees: ClearKind = {
  id: 'worktrees',
  label: 'Review worktrees',
  unit: ['worktree', 'worktrees'],
  scopes: () => ['all'],
  describe: (at) => worktreePlan(worktreeFolders(at)),
  clear(at) {
    const folders = worktreeFolders(at);
    const git = (args: string[]) => execFileSync('git', args, { cwd: at.root, stdio: 'ignore' });
    for (const name of folders) {
      const path = join(at.root, '.lens', WORKTREES_DIR, name);
      try {
        git(['worktree', 'remove', '--force', path]);
      } catch {
        // not a worktree git knows anymore: only lens's own folder, so it goes as a folder
        rmSync(path, { recursive: true, force: true, maxRetries: 3 });
      }
    }
    if (folders.length > 0)
      try {
        git(['worktree', 'prune']);
      } catch {
        /* nothing listed to prune */
      }
    return worktreePlan(folders);
  },
  warning: (at) =>
    worktreeFolders(at).length > 0 ? 'A review written in one of them goes with it, as do its notes and marks.' : null,
};

/** How the review panel was left in the repository (repoView.ts): Settings' default dock holds again. */
const view: ClearKind = {
  id: 'view',
  label: 'Review panel layout',
  unit: ['layout', 'layouts'],
  scopes: () => ['all'],
  describe(at) {
    const kept = existsSync(join(at.root, REPO_VIEW_FILE));
    return { count: kept ? 1 : 0, paths: kept ? [REPO_VIEW_FILE] : [] };
  },
  clear(at) {
    const plan = view.describe(at, 'all');
    rmSync(join(at.root, REPO_VIEW_FILE), { force: true });
    return plan;
  },
};

export const CLEAR_KINDS: ClearKind[] = [reviews, notes, marks, view, worktrees, timings];

export function clearKind(id: string): ClearKind | undefined {
  return CLEAR_KINDS.find((kind) => kind.id === id);
}

export const describeKinds = (at: ClearContext): ClearKindInfo[] => describeAll(CLEAR_KINDS, at);

/**
 * Clears the picked kinds, each in its scope. A kind or a scope it doesn't offer is an error
 * before anything is removed.
 */
export const clearKinds = (at: ClearContext, picks: Record<string, ClearScope>): Record<string, ClearPlan> =>
  clearAll(CLEAR_KINDS, at, picks);

/**
 * `lens clear`: with no kind, what each holds; `lens clear <kind> --all` clears all of it,
 * `lens clear <kind> <key>` one review's (the keys `lens clear` lists).
 */
export function runClear(rest: string[], root: string): void {
  const all = rest.includes('--all');
  const [id, key, ...extra] = rest.filter((arg) => arg !== '--all');
  if (!id) {
    for (const kind of CLEAR_KINDS) {
      const plan = kind.describe({ root, key: null, reviewKey: null }, 'all');
      console.log(`${kind.id}  ${countText(kind.unit, plan.count)}`);
      for (const path of plan.paths) console.log(`  ${path}`);
    }
    console.log('\nlens clear <kind> --all       clear all of it');
    console.log("lens clear <kind> <key>       clear one review's (the name of its folder or file)");
    return;
  }
  const kind = clearKind(id);
  if (!kind) throw new Error(`nothing called "${id}" to clear — run \`lens clear\` to see what there is`);
  if (extra.length > 0 || (all && key) || (!all && !key)) {
    throw new Error(`lens clear ${id} takes --all, or one review's key`);
  }
  if (key && !isFolderName(key)) throw new Error(`"${key}" is not a review's key`);
  const at: ClearContext = { root, key: key ?? null, reviewKey: key ?? null };
  if (key && kind.describe(at, 'this').paths.length === 0)
    throw new Error(`no ${kind.label.toLowerCase()} saved for "${key}"`);
  const plan = clearKinds(at, { [kind.id]: all ? 'all' : 'this' })[kind.id];
  console.log(`lens: cleared ${countText(kind.unit, plan.count)}`);
  for (const path of plan.paths) console.log(`  - ${path}`);
}
