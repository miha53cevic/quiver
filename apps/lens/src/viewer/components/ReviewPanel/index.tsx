// The agent's review, docked under the code or beside it (an editor's panel): its Overview, Findings and
// Drawings tabs, a strip while it isn't the newest, and at the row's end the copy for the agent and the
// dock, maximize and close buttons. Its edge resizes it; closed, it folds to its tab row. With no file
// open it is the whole editor. It exists once there's a review (panelShown), and stays while a run writes a new one.

import { ChevronUp, Copy, Maximize2, Minimize2, PanelBottom, PanelRight, X } from 'lucide-react';
import clsx from 'clsx';
import { getState, PANEL_SIZE, type PanelTab, useLens } from '../../store.ts';
import { activeFile } from '../../model/plans.ts';
import { findingLists, panelFills, panelShown, reviewDrawings } from '../../model/review.ts';
import { handoff, panelCopies } from '../../model/realConcerns.ts';
import { copyForAgent } from '../../actions/notes.ts';
import { setPanelDock, setPanelSize, showPanelTab, togglePanel, togglePanelMax } from '../../actions/agentReview.ts';
import { Overview } from './Overview.tsx';
import { Findings } from './Findings.tsx';
import { Drawings } from './Drawings.tsx';
import { Fresh } from './Fresh.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { CopiedLabel } from '@quiver/ui/CopyCommand.tsx';
import { Count } from '@quiver/ui/Count.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Resizer } from '@quiver/ui/Resizer.tsx';
import { Tab } from '@quiver/ui/Tab.tsx';
import { cssPx } from '@quiver/ui/zoom.ts';

export function ReviewPanel() {
  const panel = useLens((state) => ({
    shown: panelShown(state),
    fills: panelFills(state),
    noFile: activeFile(state) === null,
    closed: state.panelClosed,
    tab: state.panelTab,
    max: state.panelMax,
    dock: state.panelDock,
    size: state.panelSize[state.panelDock],
    openCount: findingLists(state).open.length,
    drawingCount: reviewDrawings(state).length,
  }));
  if (!panel.shown) return null;
  // a closed panel is its tab row under the code, wherever it was docked
  const closed = panel.closed && !panel.noFile;
  const beside = panel.dock === 'right' && !closed && !panel.fills;
  const tab: PanelTab = panel.tab === 'drawings' && panel.drawingCount === 0 ? 'overview' : panel.tab;
  const limits = PANEL_SIZE[panel.dock];
  const tabProps = (id: PanelTab) => ({
    flat: true,
    id: 'review-tab-' + id,
    'data-panel-tab': id,
    active: tab === id && !closed,
    onSelect: () => showPanelTab(id),
  });

  return (
    <>
      <Resizer
        id='review-resizer'
        label='resize the review panel'
        panelId='review-panel'
        panel='after'
        axis={beside ? 'x' : 'y'}
        width={panel.size}
        limits={limits}
        initial={limits.initial}
        hidden={closed || panel.fills}
        widthAt={(event, element) => {
          const box = element.getBoundingClientRect();
          const size = cssPx(beside ? box.right - event.clientX : box.bottom - event.clientY);
          return Math.min(limits.max, Math.max(limits.min, size));
        }}
        onResize={setPanelSize}
      />
      <section
        id='review-panel'
        data-part='review-panel'
        data-dock={panel.dock}
        data-closed={closed || undefined}
        data-fills={panel.fills || undefined}
        aria-label='The review'
        className={clsx('relative flex min-h-0 min-w-0 flex-col bg-background', panel.fills ? 'flex-1' : 'flex-none')}
        style={panel.fills || closed ? undefined : beside ? { width: panel.size } : { height: panel.size }}
      >
        <div className='flex h-9 flex-none items-stretch pr-2 shadow-[inset_0_-1px_0_var(--border)]'>
          <div
            role='tablist'
            className='flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]'
            // a mouse's wheel turns only up and down: here it moves the tabs sideways
            onWheel={(event) => {
              if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY;
            }}
          >
            <Tab {...tabProps('overview')}>Overview</Tab>
            <Tab {...tabProps('findings')}>
              Findings <Count>{panel.openCount}</Count>
            </Tab>
            {panel.drawingCount > 0 && (
              <Tab {...tabProps('drawings')}>
                Drawings <Count>{panel.drawingCount}</Count>
              </Tab>
            )}
          </div>
          <CopyForAgent />
          {!panel.noFile && (
            <span className='flex flex-none items-center gap-0.5'>
              <IconButton
                id='review-dock'
                size='sm'
                label={panel.dock === 'bottom' ? 'Move the review to the right' : 'Move the review to the bottom'}
                onClick={() => setPanelDock(panel.dock === 'bottom' ? 'right' : 'bottom')}
              >
                {panel.dock === 'bottom' ? <PanelRight size={14} /> : <PanelBottom size={14} />}
              </IconButton>
              <IconButton
                id='review-max'
                size='sm'
                label={panel.max ? 'Restore the review' : 'Maximize the review'}
                aria-pressed={panel.max}
                onClick={togglePanelMax}
              >
                {panel.max ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </IconButton>
              <IconButton
                id='review-close'
                size='sm'
                label={closed ? 'Open the review' : 'Close the review'}
                shortcut='p'
                onClick={togglePanel}
              >
                {closed ? <ChevronUp size={14} /> : <X size={14} />}
              </IconButton>
            </span>
          )}
        </div>
        {!closed && <Fresh />}
        {!closed && (
          <div data-part='review-body' data-tab={tab} className='min-h-0 flex-1 overflow-y-auto'>
            {tab === 'overview' && <Overview />}
            {tab === 'findings' && <Findings />}
            {tab === 'drawings' && <Drawings />}
          </div>
        )}
      </section>
    </>
  );
}

/** The handoff, once a finding is marked Real: those findings and the reader's notes, as one text for their agent */
function CopyForAgent() {
  const { shown, count, copied } = useLens((state) => ({
    shown: panelCopies(state),
    count: handoff(state).items.length + handoff(state).notes.length,
    copied: state.handoffCopied,
  }));
  if (!shown) return null;
  return (
    <span className='flex flex-none items-center pr-1'>
      <Button
        id='review-copy'
        size='xs'
        variant='ghost'
        data-copied={copied || undefined}
        className={clsx('tabular-nums', copied && 'text-add')}
        aria-label={'Copy ' + count + ' for your agent'}
        // only the count shows: the tooltip says what it copies
        {...tipAttrs('Copy ' + count + ' for your agent', { side: 'end' })}
        onClick={(event) => void copyForAgent(handoff(getState()), event.currentTarget)}
      >
        <CopiedLabel copied={copied} size={12}>
          <Copy size={12} /> {count}
        </CopiedLabel>
      </Button>
    </span>
  );
}
