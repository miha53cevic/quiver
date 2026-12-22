// The whole page: header, sidebar, editor (code or summary, with the review pill), Ask rail, and the modals.

import { ASK_WIDTH, NAV_WIDTH, useLens } from '../store.ts';
import { navShown } from '../model/tree.ts';
import { setNavWidth } from '../actions/prefs.ts';
import { askSetWidth } from '../ask/rail.ts';
import { Header } from './Header/index.tsx';
import { Nav } from './Nav/index.tsx';
import { Tabs } from './Tabs/index.tsx';
import { CodePane } from './CodePane/index.tsx';
import { SummaryPane } from './SummaryPane/index.tsx';
import { AskRail } from './AskRail/index.tsx';
import { Resizer } from '@quiver/ui/Resizer.tsx';
import { SettingsDialog } from './SettingsDialog/index.tsx';
import { KeysDialog } from './KeysDialog/index.tsx';
import { SearchDialog } from './SearchDialog/index.tsx';
import { ClearData } from './ClearData.tsx';
import { RunningDialog } from './RunningDialog.tsx';
import { ReviewPill } from './ReviewPill.tsx';
import { StatusBar } from './StatusBar/index.tsx';
import { CodeMenu } from './CodeMenu.tsx';
import { LspHover } from './LspHover.tsx';
import { cssPx } from '@quiver/ui/zoom.ts';
import { Ended } from './Ended.tsx';

export function App() {
  const { ended, navVisible, askOpen, navWidth, askWidth } = useLens((state) => ({
    ended: state.ended,
    navVisible: navShown(state),
    askOpen: state.ask.open,
    navWidth: state.navWidth,
    askWidth: state.ask.width,
  }));
  if (ended) return <Ended />;

  return (
    <>
      <Header />
      <SettingsDialog />
      <KeysDialog />
      <SearchDialog />
      <ClearData />
      <RunningDialog />
      <CodeMenu />
      <LspHover />
      <div className='flex min-h-0 flex-1 overflow-clip'>
        <Nav />
        <Resizer
          id='resizer'
          label='resize the file tree'
          panelId='nav'
          panel='before'
          width={navWidth}
          limits={NAV_WIDTH}
          initial={0}
          hidden={!navVisible}
          widthAt={(event, nav) =>
            Math.min(NAV_WIDTH.max, Math.max(NAV_WIDTH.min, cssPx(event.clientX - nav.getBoundingClientRect().left)))
          }
          onResize={setNavWidth}
        />
        <div className='@container/editor relative flex min-w-0 flex-1 flex-col'>
          <Tabs />
          <CodePane />
          <SummaryPane />
          <ReviewPill />
        </div>
        <Resizer
          id='ask-resizer'
          label='resize the Ask rail'
          panelId='ask-rail'
          panel='after'
          width={askWidth}
          limits={ASK_WIDTH}
          initial={ASK_WIDTH.initial}
          hidden={!askOpen}
          widthAt={(event, rail) =>
            Math.min(ASK_WIDTH.max, Math.max(ASK_WIDTH.min, cssPx(rail.getBoundingClientRect().right - event.clientX)))
          }
          onResize={askSetWidth}
        />
        <AskRail />
      </div>
      <StatusBar />
    </>
  );
}
