// The tabs along the window's top, in the title bar (@quiver/ui's WindowTabs): a pill per tab with the
// repository's name and its branch. New tab after them, Settings at the end.

import { Folder, Plus, Settings as Gear } from 'lucide-react';
import { flushSync } from 'react-dom';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { WindowTabs } from '@quiver/ui/WindowTabs.tsx';
import { call } from '../bridge.ts';
import { update, useStore } from '../store.ts';

/**
 * A tab dropped at a new index: the strip draws the new order at once (the drag's styles come off right
 * after), then the main process, whose next state has the same order, keeps it.
 */
function moveTab(id: string, to: number) {
  const tabId = Number(id);
  flushSync(() =>
    update(({ app }) => {
      const tab = app?.tabs.find((each) => each.id === tabId);
      if (!app || !tab) return {};
      const tabs = app.tabs.filter((each) => each !== tab);
      tabs.splice(to, 0, tab);
      return { app: { ...app, tabs } };
    }),
  );
  void call('app:moveTab', tabId, to);
}

export function TabStrip() {
  const tabs = useStore((state) => state.app?.tabs ?? []);
  const active = useStore((state) => state.app?.active);
  const hints = useStore((state) => state.hints);
  const settingsOpen = useStore((state) => state.settingsOpen);
  const branches = useStore((state) => state.snapshots);
  return (
    <WindowTabs
      className='border-b border-border'
      tabs={tabs.map((tab) => {
        const snapshot = branches[tab.id];
        return {
          id: tab.id,
          title: tab.title,
          detail: snapshot ? (snapshot.head ?? snapshot.headSha.slice(0, 7)) : null,
          icon: tab.root ? <Folder size={13} /> : <Plus size={13} />,
        };
      })}
      // Settings covers the tabs: none is in front while it's open
      activeId={settingsOpen ? null : (active ?? null)}
      hints={hints}
      onSelect={(id) => {
        update({ settingsOpen: false });
        void call('app:selectTab', id as number);
      }}
      onClose={(id) => void call('app:closeTab', id as number)}
      onMove={moveTab}
      after={
        <IconButton label='New tab' shortcut='⌘T' onClick={() => void call('app:newTab')}>
          <Plus size={14} />
        </IconButton>
      }
      end={
        <IconButton
          label='Settings'
          shortcut='⌘,'
          tipSide='end'
          aria-pressed={settingsOpen}
          onClick={() => update((state) => ({ settingsOpen: !state.settingsOpen }))}
        >
          <Gear size={14} />
        </IconButton>
      }
    />
  );
}
