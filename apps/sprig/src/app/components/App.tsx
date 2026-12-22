// The window: the tab strip, then the front tab's screen (Start, Settings, or the repository:
// toolbar · the bar · sidebar | graph | detail), and what floats over it.

import { useEffect } from 'react';
import { PANE_WIDTHS } from '../../shared/contract.ts';
import { applyTheme } from '@quiver/theme';
import { Wordmark } from '../../ui/Wordmark.tsx';
import { Resizer } from '@quiver/ui/Resizer.tsx';
import { slideIn } from '@quiver/ui/motion.ts';
import { Pending, Skeleton } from '@quiver/ui/Skeleton.tsx';
import { holdMessages, setPanes, undoLast } from '../actions.ts';
import { call } from '../bridge.ts';
import { getState, update, useFront, useStore } from '../store.ts';
import { Bar } from './Bar.tsx';
import { ContextMenu } from './ContextMenu.tsx';
import { Detail } from './Detail.tsx';
import { Dialogs } from './Dialogs.tsx';
import { KeysDialog } from './KeysDialog.tsx';
import { Graph, GraphSkeleton } from './Graph.tsx';
import { Settings } from './Settings.tsx';
import { Sidebar, SidebarSkeleton } from './Sidebar.tsx';
import { Start } from './Start.tsx';
import { TabStrip } from './TabStrip.tsx';
import { Toolbar } from './Toolbar.tsx';
import { BODY, PANE, TOOLBAR } from './look.ts';

export function App() {
  const app = useStore((state) => state.app);
  const settingsOpen = useStore((state) => state.settingsOpen);
  const { tab, snapshot, active } = useFront();
  // a repository opens whole: its skeleton stays until the history's first page is read too
  const graph = useStore((state) => (active === null ? undefined : state.graphs[active]));
  const themeName = app?.theme.name;

  useEffect(() => {
    if (app) applyTheme(document.documentElement, app.theme);
  }, [themeName]);

  // Settings' Code size: the diffs' size and rows (app.css's .diff-wrap); none set: the text's 12px
  const codeSize = app?.settings.codeSize ?? null;
  useEffect(() => {
    const root = document.documentElement.style;
    if (codeSize === null) {
      root.removeProperty('--text-code');
      root.removeProperty('--code-line');
    } else {
      root.setProperty('--text-code', codeSize + 'px');
      root.setProperty('--code-line', Math.round(codeSize * 1.5) + 'px');
    }
  }, [codeSize]);

  useKeys();

  if (!app) return null;
  return (
    <>
      <TabStrip />
      {settingsOpen || !tab?.root || !snapshot || !graph ? (
        <>
          {/* no toolbar here: the bar shows only when it has something to say */}
          <Bar />
          {settingsOpen ? <Settings /> : !tab?.root ? <Start /> : <Opening />}
        </>
      ) : (
        <>
          <Toolbar />
          <Bar />
          <Panes />
        </>
      )}
      <Dialogs />
      <KeysDialog />
      <ContextMenu />
    </>
  );
}

/**
 * A repository on its way to its first snapshot and history: the window's shape, in skeleton, under the
 * toolbar's. It shows only once the opening has taken a moment, so a quick one goes straight to the panes.
 */
function Opening() {
  const panes = useStore((state) => state.panes);
  return (
    <>
      <div className={TOOLBAR} data-part='opening'>
        <Wordmark className='mr-2' />
        <Pending label='Opening' className='flex gap-2'>
          <Skeleton size='sm' round width='84px' />
          <Skeleton size='sm' round width='84px' />
        </Pending>
      </div>
      <div className={BODY}>
        <div className={PANE} style={{ width: panes.side }}>
          <SidebarSkeleton />
        </div>
        <GraphSkeleton />
      </div>
    </>
  );
}

function Panes() {
  const panes = useStore((state) => state.panes);
  return (
    <div className={BODY}>
      <div className={PANE} id='side-pane' data-part='side' style={{ width: panes.side }}>
        <Sidebar />
      </div>
      <PaneEdge edge='side' />
      <Graph />
      {panes.detailOpen && (
        <>
          <PaneEdge edge='detail' />
          <div className={PANE} id='detail-pane' data-part='detail' ref={slideInRight} style={{ width: panes.detail }}>
            <Detail />
          </div>
        </>
      )}
    </div>
  );
}

const slideInRight = (element: HTMLElement | null) => {
  if (element) holdMessages(() => slideIn(element, 'right'));
};

/** A pane's edge: drag it, or focus it and use the arrow keys (the main process keeps the widths). */
function PaneEdge({ edge }: { edge: 'side' | 'detail' }) {
  const width = useStore((state) => state.panes[edge]);
  const { min, max, initial } = PANE_WIDTHS[edge];
  return (
    <Resizer
      id={edge + '-resizer'}
      label={edge === 'side' ? 'Resize the sidebar' : 'Resize the details'}
      panelId={edge + '-pane'}
      panel={edge === 'side' ? 'before' : 'after'}
      width={width}
      limits={{ min, max }}
      initial={initial}
      widthAt={(event, pane) => {
        const box = pane.getBoundingClientRect();
        const wanted = edge === 'side' ? event.clientX - box.left : box.right - event.clientX;
        return Math.round(Math.min(max, Math.max(min, wanted)));
      }}
      onResize={(next) => setPanes({ [edge]: next })}
    />
  );
}

/** The page's own keys: ⌘1–⌘9 pick a tab, ⌘ held shows their numbers, ⌘Z undoes the last result
 * (outside a text field, where it's the field's), Esc closes a menu or Settings. */
function useKeys() {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Meta') update({ hints: true });
      if (event.metaKey && !event.shiftKey && !event.altKey && /^[1-9]$/.test(event.key)) {
        event.preventDefault();
        const tabs = getState().app?.tabs ?? [];
        const index = event.key === '9' ? tabs.length - 1 : Number(event.key) - 1;
        const tab = tabs[index];
        if (tab) {
          update({ settingsOpen: false });
          void call('app:selectTab', tab.id);
        }
      }
      if (event.metaKey && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z' && !typing(event)) {
        if (undoLast()) event.preventDefault();
      }
      if (event.key === 'Escape') {
        const state = getState();
        if (state.menu) update({ menu: null });
        else if (state.settingsOpen && !state.dialog && !state.ask) update({ settingsOpen: false });
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === 'Meta' || !event.metaKey) update({ hints: false });
    };
    const blur = () => update({ hints: false });
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);
}

/** A key pressed in a text field is the field's */
const typing = (event: KeyboardEvent) =>
  event.target instanceof HTMLElement &&
  (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
