// The folders opened before, on an app's start screen: each row opens one, its ✕ (under the pointer, or once
// the keyboard is on it) forgets it. A row may have rows under it (lens: a repository's linked worktrees), and a
// repository that was never opened itself is only a heading over them.
import clsx from 'clsx';
import { Folder, GitBranch, X } from 'lucide-react';
import { IconButton } from './IconButton.tsx';
import { listRow } from './ListRow.tsx';
import { tipAttrs } from './Tip.tsx';

export interface RecentItem {
  /** What onOpen and onForget get: the folder */
  id: string;
  name: string;
  /** The muted line under the name: its branch, when it was opened */
  detail?: string;
  /** Its path, a line of its own (cut, whole in its tooltip); without it, the row's tooltip is the id */
  path?: string;
  /** False: a heading over its rows, not one to open (its rows were opened, it wasn't) */
  openable?: boolean;
  /** Rows under it, indented: a repository's worktrees */
  children?: RecentItem[];
}

export interface RecentListProps {
  items: RecentItem[];
  onOpen: (id: string) => void;
  onForget: (id: string) => void;
  /** Nothing opens while the app is busy opening one */
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function RecentList({ items, onOpen, onForget, disabled, label = 'Recent', className }: RecentListProps) {
  if (items.length === 0) return null;
  return (
    <section aria-label={label + ' repositories'} className={clsx('flex flex-col', className)}>
      <h2 className='mt-0 mb-2 px-2 eyebrow'>{label}</h2>
      <ul data-part='recents' className='m-0 grid list-none gap-1 p-0'>
        {items.map((item) => (
          <li key={item.id} data-part='recent-group' className='grid gap-1'>
            {item.openable === false ? (
              <div
                data-part='recent-repo'
                className='flex items-center gap-3 px-3 py-2 font-semibold text-muted-foreground'
              >
                <Folder size={15} className='flex-none' />
                {item.name}
              </div>
            ) : (
              <Row item={item} onOpen={onOpen} onForget={onForget} disabled={disabled} />
            )}
            {item.children && item.children.length > 0 && (
              <ul className='m-0 ml-8 grid list-none gap-1 border-l border-border p-0 pl-2'>
                {item.children.map((child) => (
                  <Row key={child.id} item={child} onOpen={onOpen} onForget={onForget} disabled={disabled} child />
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({
  item,
  onOpen,
  onForget,
  disabled,
  child = false,
}: {
  item: RecentItem;
  onOpen: (id: string) => void;
  onForget: (id: string) => void;
  disabled?: boolean;
  child?: boolean;
}) {
  const Tag = child ? 'li' : 'div';
  return (
    <Tag
      {...listRow(false, 'group/recent flex items-center text-foreground focus-within:bg-accent')}
      data-part='recent'
      data-worktree={child ? '' : undefined}
    >
      {/* a bare button, not a ListRow: the row's look is listRow() on the container, so its one tint covers this
          and the ✕ beside it; this is only the row's click area */}
      <button
        data-part='recent-open'
        className={clsx('flex min-w-0 flex-1 items-center gap-3 rounded-md px-3 text-left', child ? 'py-1' : 'py-2')}
        disabled={disabled}
        onClick={() => onOpen(item.id)}
        {...(item.path === undefined && tipAttrs(item.id))}
      >
        {child ? <GitBranch size={13} className='flex-none text-faint' /> : <Folder size={15} className='flex-none' />}
        <span className='grid min-w-0 flex-1'>
          <span className={child ? 'font-medium' : 'font-semibold'}>{item.name}</span>
          {item.detail && <span className='truncate text-xs text-muted-foreground'>{item.detail}</span>}
          {item.path !== undefined && (
            <span className='truncate font-mono text-xs text-faint' {...tipAttrs(item.path, { cut: true })}>
              {item.path}
            </span>
          )}
        </span>
      </button>
      <IconButton
        className='mr-2 opacity-0 group-hover/recent:opacity-100 focus-visible:opacity-100'
        size='xs'
        label={'Forget ' + item.name}
        tip={false}
        onClick={() => onForget(item.id)}
      >
        <X size={12} />
      </IconButton>
    </Tag>
  );
}
