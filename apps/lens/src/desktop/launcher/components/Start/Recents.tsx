import type { Recent } from '../../../shared/api.ts';
import { RecentList, type RecentItem } from '@quiver/ui/RecentList.tsx';
import { useApp } from '../../store.ts';
import { ago, groupRecents } from './util.ts';

/** The folders opened before (@quiver/ui's RecentList), a repository's linked worktrees under it. */
export function Recents() {
  const recents = useApp((state) => state.recents);
  const busy = useApp((state) => state.status.kind === 'working');
  const { launcher } = window.lensApp;
  const now = Date.now();
  const opened = (recent: Recent) => (recent.opened === null ? null : ago(recent.opened, now));
  const items = groupRecents(recents).map((group): RecentItem => ({
    ...(group.recent
      ? {
          id: group.recent.root,
          name: group.recent.name,
          detail: [group.recent.branch, opened(group.recent)].filter(Boolean).join(' · '),
          path: group.recent.path,
        }
      : // only its linked worktrees were opened here: the repository names them, it isn't one to open
        { id: group.main, name: group.name, openable: false }),
    children: group.worktrees.map((worktree) => ({
      id: worktree.root,
      // a worktree is named by its branch: its folder's name is often arbitrary
      name: worktree.branch ?? worktree.name,
      detail: opened(worktree) ?? undefined,
      path: worktree.path,
    })),
  }));
  return (
    <RecentList
      className='mt-6'
      items={items}
      disabled={busy}
      onOpen={(root) => launcher.openRecent(root)}
      onForget={(root) => launcher.forgetRecent(root)}
    />
  );
}
