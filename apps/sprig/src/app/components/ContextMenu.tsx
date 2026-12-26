// The right-click menu for a branch, a remote branch or a commit: ui/Menu's panel, opened at the
// pointer once the press is over (`afterPress`). It closes itself (Esc, a click outside, a pick); the store's `menu`
// follows it.

import { ArrowDown, ArrowRightLeft, ArrowUp, Copy, GitBranchPlus, GitMerge, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { afterPress, MenuItem, MenuPanel, MenuSection, MenuSeparator } from '@quiver/ui/Menu.tsx';
import { ask, askDelete, pull, push, switchTo } from '../actions.ts';
import { call } from '../bridge.ts';
import { pushInfo, short } from '../format.ts';
import { update, useFront, useStore, type Menu } from '../store.ts';

export function ContextMenu() {
  const menu = useStore((state) => state.menu);
  // the menu the press asked for, once the press is over
  const [shown, setShown] = useState<Menu | null>(null);
  // what it draws: the menu last asked for, kept while it fades out after the store's goes (a ref: nothing to re-render)
  const drawn = useRef<Menu | null>(null);
  if (menu) drawn.current = menu;
  // the store's menu is set by a right-click anywhere in the app: the press it came from is followed from here
  useEffect(() => {
    setShown(null);
    if (menu)
      afterPress(
        () => setShown(menu),
        () => update({ menu: null }),
      );
  }, [menu]);
  return (
    <MenuPanel
      open={shown !== null && shown === menu}
      // a right-click elsewhere closes this one (its pointerdown) before it opens the next
      onOpenChange={(open) => !open && update({ menu: null })}
      anchor={drawn.current && { x: drawn.current.x, y: drawn.current.y }}
      className='w-auto min-w-[240px] text-xs'
    >
      {drawn.current && <Items menu={drawn.current} />}
    </MenuPanel>
  );
}

function Items({ menu }: { menu: Menu }): ReactNode {
  const { active, snapshot } = useFront();
  if (!snapshot || active === null) return null;
  const target = menu.target;
  if (target.kind === 'branch') {
    const branch = snapshot.branches.find((entry) => entry.name === target.name);
    if (!branch) return null;
    const { publish, ahead, can } = pushInfo(branch, snapshot.hasOrigin);
    return (
      <MenuSection title={branch.name}>
        <MenuItem
          icon={<ArrowRightLeft size={14} />}
          hint='double-click'
          disabled={branch.head}
          onSelect={() => void switchTo(branch.name)}
        >
          Switch to {branch.name}
        </MenuItem>
        <MenuItem
          icon={<ArrowDown size={14} />}
          hint={branch.upstream ? branch.behind : '–'}
          disabled={!branch.upstream || branch.behind === 0}
          onSelect={() => void pull(branch.name)}
        >
          Pull
        </MenuItem>
        <MenuItem
          icon={<ArrowUp size={14} />}
          hint={publish ? undefined : ahead}
          disabled={!can}
          onSelect={() => void push(branch.name)}
        >
          {publish ? 'Publish' : 'Push'}
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          icon={<GitBranchPlus size={14} />}
          onSelect={() => ask({ kind: 'new-branch', from: branch.name, label: branch.name })}
        >
          New branch from here…
        </MenuItem>
        <MenuItem icon={<Pencil size={14} />} onSelect={() => ask({ kind: 'rename', name: branch.name })}>
          Rename…
        </MenuItem>
        {branch.pr && (
          <MenuItem icon={<GitMerge size={14} />} onSelect={() => void call('repo:openPr', active, branch.pr!.number)}>
            Open PR #{branch.pr.number}
          </MenuItem>
        )}
        <MenuItem icon={<Copy size={14} />} onSelect={() => void call('app:copy', branch.name)}>
          Copy name
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          icon={<Trash2 size={14} />}
          danger
          disabled={branch.head}
          onSelect={() => void askDelete(branch.name)}
        >
          Delete…
        </MenuItem>
      </MenuSection>
    );
  }
  if (target.kind === 'remote') {
    return (
      <MenuSection title={target.name}>
        <MenuItem icon={<ArrowRightLeft size={14} />} hint='double-click' onSelect={() => void switchTo(target.name)}>
          Switch to {target.name.replace(/^[^/]+\//, '')}
        </MenuItem>
        <MenuItem
          icon={<GitBranchPlus size={14} />}
          onSelect={() => ask({ kind: 'new-branch', from: target.name, label: target.name })}
        >
          New branch from here…
        </MenuItem>
        <MenuItem icon={<Copy size={14} />} onSelect={() => void call('app:copy', target.name)}>
          Copy name
        </MenuItem>
      </MenuSection>
    );
  }
  return (
    <MenuSection title={short(target.sha)}>
      <MenuItem
        icon={<GitBranchPlus size={14} />}
        onSelect={() => ask({ kind: 'new-branch', from: target.sha, label: short(target.sha) })}
      >
        New branch from this commit…
      </MenuItem>
      <MenuItem icon={<Copy size={14} />} onSelect={() => void call('app:copy', target.sha)}>
        Copy sha
      </MenuItem>
    </MenuSection>
  );
}
