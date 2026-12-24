import clsx from 'clsx';
import { flushSync } from 'react-dom';
import { ArrowLeftRight, Folder, Plug, Plus } from 'lucide-react';
import type { StripState, StripTab } from '../shared/api.ts';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { TAB_BUTTON } from '@quiver/ui/Tab.tsx';
import { WindowTabs } from '@quiver/ui/WindowTabs.tsx';
import { THEME_TRIGGER, ThemeTrigger } from '@quiver/ui/ThemeMenu.tsx';
import { useStrip } from './store.ts';

function TabIcon({ icon }: { icon: StripTab['icon'] }) {
  if (icon === 'folder') return <Folder size={13} />;
  if (icon === 'setup') return <Plug size={13} />;
  return <Plus size={13} />;
}

/**
 * What the App button says, and the dot it carries: the reviews' pages know nothing of the app, so
 * this is all a review tab shows of an update. Strongest first: an update running, git missing (lens
 * can't work), an update that failed, something to install, an update offered.
 */
function appButton({ update, setupMissing, gitMissing }: StripState): {
  label: string;
  dot: string | null;
  live: boolean;
} {
  if (update.kind === 'applying') {
    return { label: `App: updating to lens ${update.version}`, dot: '[--dot:var(--primary)]', live: true };
  }
  if (gitMissing) return { label: "App: git wasn't found", dot: '[--dot:var(--destructive)]', live: false };
  if (update.kind === 'failed') return { label: 'App: ' + update.label, dot: '[--dot:var(--risk)]', live: false };
  if (setupMissing) return { label: 'App: not everything is installed', dot: '[--dot:var(--risk)]', live: false };
  if (update.kind === 'available') {
    return { label: `App: lens ${update.version} is available`, dot: '[--dot:var(--primary)]', live: false };
  }
  return { label: 'App', dot: null, live: false };
}

/**
 * A tab dropped at a new index: the strip draws the new order at once (the drag's styles come off right
 * after), then the main process, whose next state has the same order, keeps it.
 */
function moveTab(id: string, to: number) {
  const tabId = Number(id);
  flushSync(() =>
    useStrip.setState(({ strip }) => {
      if (!strip) return {};
      const tab = strip.tabs.find((each) => each.id === tabId);
      if (!tab) return {};
      const tabs = strip.tabs.filter((each) => each !== tab);
      tabs.splice(to, 0, tab);
      return { strip: { ...strip, tabs } };
    }),
  );
  window.lensApp.strip.move(tabId, to);
}

/** A review tab's one button, over the tab's end so it takes no room: an icon alone, the title says what it swaps */
function changeButton(tab: StripTab) {
  if (!tab.canChange) return undefined;
  return (
    <IconButton
      size='xs'
      className={TAB_BUTTON}
      label="Change what's reviewed"
      title="Change what's reviewed"
      onClick={() => window.lensApp.strip.change(tab.id)}
    >
      <ArrowLeftRight size={12} />
    </IconButton>
  );
}

/** The window's title bar: the tabs, then what applies to the whole app. */
export function Strip() {
  const state = useStrip((store) => store.strip);
  if (!state) return null;
  const { strip } = window.lensApp;
  const app = appButton(state);
  const shownUpdate = ['applying', 'failed', 'available'].includes(state.update.kind) ? state.update.kind : undefined;
  return (
    <WindowTabs
      tabs={state.tabs.map((tab) => ({
        id: tab.id,
        title: tab.title,
        detail: tab.detail,
        icon: <TabIcon icon={tab.icon} />,
        actions: changeButton(tab),
      }))}
      activeId={state.activeId}
      hints={state.hints}
      onSelect={(id) => strip.select(id as number)}
      onClose={(id) => strip.close(id as number)}
      onMove={moveTab}
      // a click acts without taking the focus, which stays in the tab's page: the ring is for keys
      keepFocus
      after={
        <IconButton id='new-tab' label='New tab' onClick={() => strip.add()}>
          <Plus size={14} />
        </IconButton>
      }
      end={
        <>
          <IconButton
            id='theme-btn'
            label={'Code theme: ' + state.theme.name}
            className={THEME_TRIGGER}
            // the viewer's own theme menu (ui/ThemeMenu), with its button here and its list in a view
            // of its own over the tab's page: a popover of this page would open underneath that
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              strip.themeMenu(rect.right, rect.bottom);
            }}
          >
            <ThemeTrigger />
          </IconButton>
          <IconButton
            id='setup-btn'
            label={app.label}
            data-missing={state.setupMissing || undefined}
            data-update={shownUpdate}
            onClick={() => strip.setup()}
          >
            <Plug size={15} />
            {app.dot && <span className={clsx('dot absolute top-1 right-1', app.dot, app.live && 'pulse')} />}
          </IconButton>
        </>
      }
    />
  );
}
