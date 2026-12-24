// The top bar's way into the drawer: two icon tabs, Chat and Decisions. A click opens the drawer on that side, or
// closes it when it's the side shown (as 1 and 2 do), so no tab may be in front. Decisions carries how many are open;
// Chat carries nothing: a new reply peeks over the composer instead. Icons alone: each tab's label is its tooltip,
// with its key.
import { MessagesSquare, SquareCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Tab } from '@quiver/ui/Tab.tsx';
import { answerLabel } from '../../shared/answers.ts';
import { toggleDrawer } from '../actions.ts';
import { usePlanner, type DrawerTab } from '../store.ts';

function Side({
  side,
  label,
  shortcut,
  children,
}: {
  side: DrawerTab;
  label: string;
  shortcut: string;
  children: ReactNode;
}) {
  const shown = usePlanner((state) => state.settings.railOpen && state.drawerTab === side);
  return (
    <Tab
      active={shown}
      label={label}
      shortcut={shortcut}
      id={`drawer-${side}`}
      data-side={side}
      onSelect={() => toggleDrawer(side)}
    >
      {children}
    </Tab>
  );
}

export function PanelToggle() {
  const open = usePlanner(
    (state) => state.decisions.filter((decision) => !answerLabel(decision, state.answers[decision.id])).length,
  );
  return (
    <span data-part='drawer-toggles' role='tablist' aria-label='Drawer' className='inline-flex flex-none gap-1'>
      <Side side='chat' label='Chat' shortcut='1'>
        <MessagesSquare size={16} />
      </Side>
      <Side side='decisions' label={open ? `Decisions · ${open} open` : 'Decisions'} shortcut='2'>
        <SquareCheck size={16} />
        {open > 0 && (
          <span
            data-part='decisions-open'
            className='absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-muted px-1 text-xs font-bold text-muted-foreground tabular-nums ring-1 ring-border'
          >
            {open}
          </span>
        )}
      </Side>
    </span>
  );
}
