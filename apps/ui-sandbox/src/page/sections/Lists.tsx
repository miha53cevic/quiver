// What a list or a strip is made of: Tab, WindowTabs, ListRow, Disclosure.
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeftRight, Folder, ListChecks, MessagesSquare, Plus, Settings, Trash2 } from 'lucide-react';
import { Disclosure, disclosureSummaryHtml } from '@quiver/ui/Disclosure.tsx';
import { StatusLetter } from '@quiver/ui/FileStatus.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { ListRow, listRow } from '@quiver/ui/ListRow.tsx';
import { RecentList, type RecentItem } from '@quiver/ui/RecentList.tsx';
import { Tab, TAB_BUTTON } from '@quiver/ui/Tab.tsx';
import { startTabDrag } from '@quiver/ui/tabSort.ts';
import { WindowTabs, type WindowTab } from '@quiver/ui/WindowTabs.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

/** A window's tabs: two repositories (one with a button of its own) and a new tab */
const WINDOW_TABS: WindowTab[] = [
  { id: 1, title: 'storefront', detail: 'main', icon: <Folder size={13} /> },
  {
    id: 2,
    title: 'docs-site',
    detail: 'feat/search-index-rebuild',
    icon: <Folder size={13} />,
    actions: (
      <IconButton size='xs' className={TAB_BUTTON} label='Change the project'>
        <ArrowLeftRight size={12} />
      </IconButton>
    ),
  },
  { id: 3, title: 'New tab', icon: <Plus size={13} /> },
];

/** One window's strip, its tabs moving and picked as an app's would */
function WindowStrip({ hints = false, none = false }: { hints?: boolean; none?: boolean }) {
  const [tabs, setTabs] = useState(WINDOW_TABS);
  const [active, setActive] = useState<WindowTab['id']>(1);
  return (
    <WindowTabs
      className='w-[720px] rounded-md border border-border'
      tabs={tabs}
      activeId={none ? null : active}
      hints={hints}
      onSelect={setActive}
      onClose={(id) => setTabs((all) => all.filter((tab) => tab.id !== id))}
      onMove={(moved, to) =>
        flushSync(() =>
          setTabs((all) => {
            const tab = all.find((each) => String(each.id) === moved)!;
            const rest = all.filter((each) => each !== tab);
            rest.splice(to, 0, tab);
            return rest;
          }),
        )
      }
      after={
        <IconButton label='New tab' shortcut='⌘T'>
          <Plus size={14} />
        </IconButton>
      }
      end={
        <IconButton label='Settings' shortcut='⌘,' tipSide='end'>
          <Settings size={14} />
        </IconButton>
      }
    />
  );
}

export function WindowTabsSpecimens() {
  return (
    <Panel className='flex-col'>
      <Specimen label='a window’s strip: one in front, a detail cut off, a tab with a button; drag one, close one, scroll with the wheel'>
        <WindowStrip />
      </Specimen>
      <Specimen label='⌘ held: each tab’s number over its icon'>
        <WindowStrip hints />
      </Specimen>
      <Specimen label='none in front: another screen covers the tabs (sprig’s Settings)'>
        <WindowStrip none />
      </Specimen>
      <Specimen label='the room for macOS’s traffic lights shows only with data-platform=darwin on <html>, and not in full screen'>
        <span className='text-xs text-muted-foreground'>(the sandbox sets neither)</span>
      </Specimen>
    </Panel>
  );
}

const FILES = ['src/app.ts', 'src/store.ts', 'src/types.ts'];
const LIST = 'grid w-[260px] gap-1 font-mono text-xs [&>button]:px-2 [&>button]:py-1 [&>button]:font-mono';

export function TabSpecimens() {
  const [tab, setTab] = useState(0);
  const [flatTab, setFlatTab] = useState(0);
  const [iconTab, setIconTab] = useState<'chat' | 'decisions'>('chat');
  const [stripTabs, setStripTabs] = useState(['lens', 'sprig', 'floorplan']);
  return (
    <Panel className='flex-col'>
      <Specimen label='a row of tabs: in front, behind; one with buttons that float over its end'>
        <div className='flex gap-1' role='tablist'>
          {['app.ts', 'store.ts'].map((name, index) => (
            <Tab
              key={name}
              mono
              active={tab === index}
              onSelect={() => setTab(index)}
              onClose={() => {}}
              closeLabel={'Close ' + name}
            >
              <StatusLetter status='modified' />
              {name}
            </Tab>
          ))}
          <Tab
            active={false}
            floatButtons
            onSelect={() => {}}
            onClose={() => {}}
            closeLabel='Close storefront'
            actions={
              <IconButton size='xs' className={TAB_BUTTON} label='Change the project'>
                <ArrowLeftRight size={12} />
              </IconButton>
            }
          >
            <Folder size={13} />
            storefront
          </Tab>
        </div>
      </Specimen>
      <Specimen label="flat: an editor's tabs">
        <div className='flex' role='tablist'>
          {['app.ts', 'store.ts', 'types.ts'].map((name, index) => (
            <Tab
              key={name}
              flat
              mono
              active={flatTab === index}
              onSelect={() => setFlatTab(index)}
              onClose={() => {}}
              closeLabel={'Close ' + name}
            >
              {name}
            </Tab>
          ))}
        </div>
      </Specimen>
      <Specimen label='the only tab: no close; buttons beside its words (actions, not floating)'>
        <div className='flex gap-1' role='tablist'>
          <Tab active onSelect={() => {}}>
            <Folder size={13} />
            storefront
          </Tab>
          <Tab
            active={false}
            onSelect={() => {}}
            onClose={() => {}}
            closeLabel='Close docs-site'
            actions={
              <IconButton size='xs' className={TAB_BUTTON} label='Change the project'>
                <ArrowLeftRight size={12} />
              </IconButton>
            }
          >
            <Folder size={13} />
            docs-site
          </Tab>
        </div>
      </Specimen>
      <Specimen label='icon tabs (label): in front, behind with a badge; the label is the tooltip, with its key'>
        <div className='flex gap-1' role='tablist'>
          <Tab
            active={iconTab === 'chat'}
            label='Chat'
            shortcut='c'
            id='tab-icon-chat'
            onSelect={() => setIconTab('chat')}
          >
            <MessagesSquare size={16} />
          </Tab>
          <Tab
            active={iconTab === 'decisions'}
            label='Decisions'
            shortcut='d'
            id='tab-icon-decisions'
            onSelect={() => setIconTab('decisions')}
          >
            <ListChecks size={16} />
            <span
              data-part='tab-badge'
              className='absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-muted px-1 text-xs font-bold text-muted-foreground tabular-nums ring-1 ring-border'
            >
              2
            </span>
          </Tab>
        </div>
      </Specimen>
      <Specimen label="an app's strip: drag a tab to move it (tabSort)">
        <div className='flex gap-1' role='tablist'>
          {stripTabs.map((name) => (
            <Tab
              key={name}
              data-tab={name}
              active={name === stripTabs[0]}
              floatButtons
              onPointerDown={(event) =>
                startTabDrag(event.nativeEvent, event.currentTarget, {
                  onMove: (moved, to) =>
                    flushSync(() =>
                      setStripTabs((names) => {
                        const rest = names.filter((each) => each !== moved);
                        rest.splice(to, 0, moved);
                        return rest;
                      }),
                    ),
                })
              }
              onClose={() => {}}
              closeLabel={'Close ' + name}
            >
              <Folder size={13} />
              {name}
            </Tab>
          ))}
        </div>
      </Specimen>
    </Panel>
  );
}

export function ListRowSpecimens() {
  const [row, setRow] = useState(1);
  const [held, setHeld] = useState(0);
  return (
    <Panel>
      <Specimen label='rest, selected, rest; hover one'>
        <div className={LIST}>
          {FILES.map((path, index) => (
            <ListRow key={path} selected={row === index} onClick={() => setRow(index)}>
              {path}
            </ListRow>
          ))}
        </div>
      </Specimen>
      <Specimen label='disabled'>
        <div className={LIST}>
          <ListRow disabled>src/gone.ts</ListRow>
        </div>
      </Specimen>
      <Specimen label='listRow(): a row that holds buttons of its own'>
        <div className='grid w-[260px] gap-1 text-xs'>
          {['storefront', 'docs-site'].map((name, index) => (
            <div
              key={name}
              {...listRow(held === index, 'flex items-center gap-2 px-2 py-1')}
              onClick={() => setHeld(index)}
            >
              <Folder size={13} />
              <span className='min-w-0 flex-1'>{name}</span>
              <IconButton size='xs' label={'Forget ' + name} tip={false}>
                <Trash2 size={12} />
              </IconButton>
            </div>
          ))}
        </div>
      </Specimen>
    </Panel>
  );
}

export function DisclosureSpecimens() {
  const [open, setOpen] = useState(true);
  return (
    <Panel>
      <Specimen label='open, then closed'>
        <div className={LIST}>
          <Disclosure open={open} onClick={() => setOpen(!open)}>
            src/app.ts:42
          </Disclosure>
          {open && <div className='px-6 text-xs text-faint'>what it shows, under it</div>}
        </div>
      </Specimen>
      <Specimen label='disclosureSummaryHtml: the same row in markup built as text (a <details>)'>
        <div className={LIST}>
          <details
            data-part='disclosure-details'
            open
            dangerouslySetInnerHTML={{
              __html:
                disclosureSummaryHtml('src/store.ts:12') + '<div class="px-6 text-xs text-faint">what it shows</div>',
            }}
          />
        </div>
      </Specimen>
      <Specimen label='disabled: it stays shut'>
        <div className={LIST}>
          <Disclosure open={false} disabled>
            dismissed
          </Disclosure>
        </div>
      </Specimen>
    </Panel>
  );
}

const RECENTS: RecentItem[] = [
  {
    id: '/Users/you/code/quiver',
    name: 'quiver',
    detail: 'main · 2 min ago',
    path: '~/code/quiver',
    children: [
      { id: '/Users/you/code/quiver-wt/plan', name: 'feat/plan', detail: 'yesterday', path: '~/code/quiver-wt/plan' },
    ],
  },
  {
    id: '/Users/you/code/shop',
    name: 'shop',
    openable: false,
    children: [{ id: '/Users/you/code/shop-wt/fix', name: 'fix/cart', path: '~/code/shop-wt/fix' }],
  },
  { id: '/Users/you/code/orders-api', name: 'orders-api', detail: 'feat/refunds · 4 days ago' },
];

export function RecentListSpecimens() {
  const [items, setItems] = useState(RECENTS);
  const [opened, setOpened] = useState<string | null>(null);
  const forget = (id: string) =>
    setItems((list) =>
      list
        .filter((item) => item.id !== id)
        .map((item) => ({ ...item, children: item.children?.filter((child) => child.id !== id) })),
    );
  return (
    <Panel>
      <Specimen
        wide
        label='a repository with its path and a worktree under it; one only its worktree was opened from (a heading); one with no path (its tooltip is the folder); ✕ under the pointer forgets it'
      >
        <div className='grid w-full max-w-[560px] gap-2'>
          <RecentList items={items} onOpen={setOpened} onForget={forget} />
          <p data-part='sandbox-opened' className='m-0 px-2 text-xs text-muted-foreground'>
            {opened ? 'opened ' + opened : 'nothing opened yet'}
          </p>
        </div>
      </Specimen>
      <Specimen label='busy opening one: nothing else opens'>
        <RecentList
          className='w-full max-w-[560px]'
          items={RECENTS.slice(2)}
          onOpen={() => {}}
          onForget={() => {}}
          disabled
        />
      </Specimen>
    </Panel>
  );
}
