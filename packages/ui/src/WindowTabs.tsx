// A desktop window's title bar as a strip of tabs (lens's app, sprig): a pill per tab with its icon, name and
// detail; ⌘ held shows each one's number as a keycap over its icon; a tab dragged along the strip moves there
// (tabSort); a closed tab narrows out and stays narrowed until the app's next tabs take it out. The bar is the
// window's drag area, and leaves room for the window's own buttons: macOS's traffic lights while the page's
// <html> has data-platform='darwin' and no data-fullscreen, the titlebar-area insets elsewhere.

import type { ReactNode } from 'react';
import { Kbd } from './Kbd.tsx';
import { cn } from './cn.ts';
import { narrowOut, widenIn } from './motion.ts';
import { Tab } from './Tab.tsx';
import { startTabDrag } from './tabSort.ts';

export interface WindowTab {
  id: number | string;
  title: string;
  /** Muted after the title (a branch, what's reviewed); cut off first */
  detail?: string | null;
  icon: ReactNode;
  /** More buttons on the tab (Tab's `actions`, TAB_BUTTON's look): shown over its end */
  actions?: ReactNode;
}

interface WindowTabsProps {
  tabs: WindowTab[];
  /** The tab in front; null when none is (another screen covers them) */
  activeId: number | string | null;
  /** ⌘ is held: each tab shows the number that picks it */
  hints: boolean;
  onSelect: (id: WindowTab['id']) => void;
  /** Called once the tab has narrowed out; the tab stays narrowed until `tabs` leaves it out */
  onClose: (id: WindowTab['id']) => void;
  /** A tab dropped at index `to`: draw the new order at once (flushSync), the drag's styles come off right after */
  onMove: (id: string, to: number) => void;
  /** Right after the tabs: the New tab button */
  after?: ReactNode;
  /** At the strip's end: what applies to the whole app */
  end?: ReactNode;
  /**
   * A press doesn't take the focus: for a strip that is a page of its own over the tabs' pages (lens's), where
   * the focus belongs in the tab's page and the ring is for keys
   */
  keepFocus?: boolean;
  className?: string;
}

/** The number that picks the tab at this index: ⌘1–⌘8, and ⌘9 the last one, as in a browser. */
function hintOf(index: number, count: number): string | null {
  if (index < 8) return String(index + 1);
  return index === count - 1 ? '9' : null;
}

/**
 * The tab in front stays in sight when there are more tabs than the strip has room for. On the tab's button,
 * since the tab's own ref widens it in when it opens.
 */
function keepInSight(button: HTMLElement | null) {
  button?.closest('[data-tab]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function WindowTabs({
  tabs,
  activeId,
  hints,
  onSelect,
  onClose,
  onMove,
  after,
  end,
  keepFocus,
  className,
}: WindowTabsProps) {
  return (
    <header
      data-part='window-tabs'
      className={cn(
        // the right inset is where Windows draws its window buttons; the left, macOS's traffic lights
        'flex h-[40px] flex-none items-center gap-1 bg-background pr-[max(calc(var(--spacing)*3),calc(var(--screen-w)-env(titlebar-area-x,0px)-env(titlebar-area-width,var(--screen-w))))] pl-[max(calc(var(--spacing)*3),env(titlebar-area-x,0px))] select-none [-webkit-app-region:drag] [:root[data-platform=darwin]:not([data-fullscreen])_&]:pl-[max(78px,env(titlebar-area-x,0px))] [&_button]:[-webkit-app-region:no-drag] [&>span]:min-w-[48px]',
        className,
      )}
      onMouseDown={keepFocus ? (event) => event.preventDefault() : undefined}
    >
      <div
        className='-mx-1 flex min-w-0 gap-1 overflow-x-auto p-1 [scrollbar-width:none] [-webkit-app-region:no-drag]'
        role='tablist'
        data-hints={hints || undefined}
        // a mouse's wheel turns only up and down: here it moves the tabs sideways
        onWheel={(event) => {
          if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY;
        }}
      >
        {tabs.map((tab, index) => {
          const active = tab.id === activeId;
          const hint = hints ? hintOf(index, tabs.length) : null;
          return (
            <Tab
              key={tab.id}
              tabRef={widenIn}
              mainRef={active ? keepInSight : undefined}
              data-tab={tab.id}
              active={active}
              floatButtons
              onSelect={() => onSelect(tab.id)}
              onPointerDown={(event) => startTabDrag(event.nativeEvent, event.currentTarget, { onMove })}
              onClose={() =>
                narrowOut(
                  document.querySelector(`[data-part="tab"][data-tab="${tab.id}"]`),
                  () => onClose(tab.id),
                  // held until the app's answer: it may keep this one
                  true,
                )
              }
              closeLabel={'Close ' + tab.title}
              actions={tab.actions}
            >
              {/* the number over the icon, which keeps its place: the tabs don't move while ⌘ is held */}
              <span className='relative inline-flex'>
                <span className={hint ? 'invisible inline-flex' : 'inline-flex'}>{tab.icon}</span>
                {hint && (
                  <span className='absolute inset-0 flex items-center justify-center'>
                    <Kbd size='sm' combo={hint} />
                  </span>
                )}
              </span>
              <span className='font-semibold'>{tab.title}</span>
              {tab.detail && (
                // one weight, in front or not: the tabs after it don't move
                <span className='overflow-hidden font-normal text-ellipsis text-muted-foreground'>{tab.detail}</span>
              )}
            </Tab>
          );
        })}
      </div>
      {after}
      <span className='flex-1' />
      {end}
    </header>
  );
}
