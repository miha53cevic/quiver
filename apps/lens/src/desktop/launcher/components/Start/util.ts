import type { Recent } from '../../../shared/api.ts';

/** How long ago a time was, as a person says it (@quiver/update's, which the update row says it with) */
export { ago } from '@quiver/update';

/** The keys that open a repository: ⌘O on a Mac, Ctrl O elsewhere (main.tsx listens for both). */
export function openKeys(platform: string): string {
  return platform === 'darwin' ? '⌘O' : 'Ctrl O';
}

/**
 * A repository in Start's list: the main worktree (a recent, or null when only its linked worktrees
 * were opened here), then the linked ones opened here, most recent first.
 */
export interface RecentGroup {
  main: string;
  /** The main worktree's name, for a group whose main worktree isn't a recent */
  name: string;
  recent: Recent | null;
  worktrees: Recent[];
}

/** The recents, a repository's worktrees under it, in the order its most recent one was opened. */
export function groupRecents(recents: Recent[]): RecentGroup[] {
  const groups = new Map<string, RecentGroup>();
  for (const recent of recents) {
    const main = recent.main ?? recent.root;
    let group = groups.get(main);
    if (!group) {
      group = { main, name: main.split('/').at(-1) ?? main, recent: null, worktrees: [] };
      groups.set(main, group);
    }
    if (recent.main === null) group.recent = recent;
    else group.worktrees.push(recent);
  }
  return [...groups.values()];
}
