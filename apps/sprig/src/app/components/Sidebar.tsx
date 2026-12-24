// The left pane: a filter (search, and icon toggles for all / open / merged), the local branches
// with their state and PR marks, origin's branches no local one tracks, the worktrees and the
// stashes. A branch row is dragged onto another (only here, not in the graph) to rebase, merge or
// fast-forward; double-click switches to it; right-click opens its menu.

import {
  Archive,
  Cloud,
  CloudOff,
  FolderGit2,
  FolderX,
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  List,
  Search,
} from 'lucide-react';
import { useState, type DragEvent } from 'react';
import type { Branch, Pr, Worktree } from '../../shared/types.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { listRow } from '@quiver/ui/ListRow.tsx';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { Pending, Skeleton } from '@quiver/ui/Skeleton.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { askClearStashes, dropOn, openBranchMenu, openCleanup, select, switchTo } from '../actions.ts';
import { call } from '../bridge.ts';
import { ago, plural, worktreeName } from '../format.ts';
import { update, useFront, useStore, type Filter } from '../store.ts';
import { ROW, ROW_META, ROW_NAME, SCROLL } from './look.ts';
import { SectionHead } from './SectionHead.tsx';

const DRAG_TYPE = 'application/x-sprig-branch';

const FILTER = 'flex items-center gap-1 border-b border-border p-2';
/** A branch another is dragged over: the accent around it, inside */
const DROP = 'data-drop:shadow-[inset_0_0_0_2px_var(--primary)]';
/** Gone from origin (a branch) or from disk (a worktree's folder): an icon in the warning colour */
const GONE = 'inline-flex flex-none text-risk';

/** Widths for the skeleton's names: ragged, as branch names are */
const NAME_WIDTHS = ['46%', '64%', '38%', '58%', '50%'];

/** The sidebar before the repository's first snapshot: the filter, and a section of branch rows. */
export function SidebarSkeleton() {
  return (
    <Pending label='Reading the branches'>
      <div className={FILTER}>
        <Skeleton size='sm' />
      </div>
      <div className='px-3 pt-3 pb-1'>
        <Skeleton width='60px' />
      </div>
      {NAME_WIDTHS.map((width, index) => (
        <div key={index} className={ROW}>
          <Skeleton size='icon' />
          <Skeleton width={width} />
        </div>
      ))}
    </Pending>
  );
}

export function Sidebar() {
  const { snapshot, selection, active } = useFront();
  const filter = useStore((state) => state.filter);
  const query = useStore((state) => state.query.trim().toLowerCase());
  const [closed, setClosed] = useState<Record<string, boolean>>({ remote: true });
  if (!snapshot) return null;
  const matches = (name: string) => !query || name.toLowerCase().includes(query);
  const local = snapshot.branches.filter(
    (branch) =>
      matches(branch.name) &&
      (filter === 'all' || (filter === 'open' ? branch.state === 'open' : branch.state !== 'open')),
  );
  const remotes =
    filter === 'merged' ? [] : snapshot.remotes.filter((remote) => remote.notLocal && matches(remote.name));
  const cleanable = snapshot.branches.filter((branch) => !branch.protected && !branch.head && branch.state !== 'open');
  const worktreesCleanable = snapshot.worktrees.filter(
    (tree) => !tree.main && !tree.current && (tree.merged || tree.prunable),
  );
  const section = (key: string, title: string, count: number, action?: React.ReactNode) => (
    <SectionHead
      title={title}
      count={count}
      open={!closed[key]}
      onToggle={() => setClosed((now) => ({ ...now, [key]: !now[key] }))}
    >
      {action}
    </SectionHead>
  );
  return (
    <>
      <FilterBar />
      <div className={cn(SCROLL, 'pb-2')} data-part='sidebar'>
        {section(
          'local',
          'Local',
          local.length,
          cleanable.length > 0 ? (
            <CleanupMark
              part='branch-cleanup-mark'
              label={`Clean up ${cleanable.length}`}
              onClick={() => void openCleanup('branch-cleanup')}
            />
          ) : undefined,
        )}
        {!closed.local &&
          local.map((branch) => (
            <BranchRow
              key={branch.name}
              branch={branch}
              root={snapshot.root}
              selected={selection?.kind === 'branch' && selection.name === branch.name}
            />
          ))}
        {remotes.length > 0 && section('remote', 'Remote · origin', remotes.length)}
        {!closed.remote &&
          remotes.map((remote) => (
            <div
              key={remote.name}
              {...listRow(false, ROW)}
              data-part='sidebar-row'
              onDoubleClick={() => void switchTo(remote.name)}
              onContextMenu={(event) => {
                event.preventDefault();
                void openBranchMenu(event.clientX, event.clientY, remote.name, true);
              }}
            >
              <Cloud size={13} className='flex-none text-muted-foreground' />
              <span className={ROW_NAME} {...tipAttrs(remote.short, { cut: true })}>
                {remote.short}
              </span>
            </div>
          ))}
        {filter !== 'merged' || worktreesCleanable.length > 0 ? (
          <>
            {section(
              'worktrees',
              'Worktrees',
              snapshot.worktrees.length,
              worktreesCleanable.length > 0 ? (
                <CleanupMark
                  part='worktree-cleanup-mark'
                  label={`Clean up ${worktreesCleanable.length}`}
                  onClick={() => void openCleanup('worktree-cleanup')}
                />
              ) : undefined,
            )}
            {!closed.worktrees &&
              snapshot.worktrees
                .filter((tree) => matches(worktreeName(snapshot.root, tree.path)) || matches(tree.branch ?? ''))
                .map((tree) => (
                  <WorktreeRow
                    key={tree.path}
                    tree={tree}
                    name={tree.main ? 'main folder' : worktreeName(snapshot.root, tree.path)}
                    selected={selection?.kind === 'worktree' && selection.path === tree.path}
                    onOpen={() => !tree.current && active !== null && void call('repo:openWorktree', active, tree.path)}
                  />
                ))}
          </>
        ) : null}
        {snapshot.stashes.length > 0 && filter !== 'merged' && (
          <>
            {section(
              'stashes',
              'Stashes',
              snapshot.stashes.length,
              <Button
                variant='ghost'
                size='xs'
                className='opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100'
                onClick={askClearStashes}
              >
                Clear…
              </Button>,
            )}
            {!closed.stashes &&
              snapshot.stashes
                .filter((stash) => matches(stash.message))
                .map((stash) => (
                  <div
                    key={stash.sha}
                    {...listRow(selection?.kind === 'stash' && selection.sha === stash.sha, ROW)}
                    data-part='sidebar-row'
                    onClick={() => select({ kind: 'stash', sha: stash.sha })}
                    {...tipAttrs(stash.message, { cut: true })}
                  >
                    <Archive size={13} className='flex-none text-muted-foreground' />
                    <span className={ROW_NAME}>{stash.message}</span>
                    <span className={ROW_META}>{ago(stash.date)}</span>
                  </div>
                ))}
          </>
        )}
      </div>
    </>
  );
}

/**
 * `tone`: the colour of the state it shows, always, so the icons tell the filters apart; the pressed ring
 * says which one is picked. It names IconButton's own variants, so `cn` replaces its colours rather than
 * stacking with them.
 */
const FILTERS: { value: Filter; label: string; icon: typeof List; tone: string }[] = [
  { value: 'all', label: 'All branches', icon: List, tone: 'aria-pressed:text-foreground' },
  {
    value: 'open',
    label: 'Open branches (not merged)',
    icon: GitBranch,
    tone: 'text-add not-disabled:not-aria-pressed:hover:text-add aria-pressed:text-add',
  },
  {
    value: 'merged',
    label: 'Merged, stacked and gone branches',
    icon: GitMerge,
    tone: 'text-breaks not-disabled:not-aria-pressed:hover:text-breaks aria-pressed:text-breaks',
  },
];

function FilterBar() {
  const filter = useStore((state) => state.filter);
  const query = useStore((state) => state.query);
  return (
    <div className={FILTER}>
      <Field
        size='sm'
        id='branch-filter'
        className='min-w-0 flex-1 pr-1'
        icon={<Search size={13} />}
        end={!query && <Kbd size='sm' combo='⌘F' />}
        placeholder='Filter'
        value={query}
        onChange={(event) => update({ query: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            update({ query: '' });
            event.currentTarget.blur();
          }
        }}
      />
      {/* Segmented's track, with icon buttons that always wear the state they show */}
      <span className='inline-flex flex-none rounded-full bg-muted p-1' role='group' aria-label='Show'>
        {FILTERS.map(({ value, label, icon: Icon, tone }) => (
          <IconButton
            key={value}
            data-filter={value}
            label={label}
            size='xs'
            tipSide='start'
            className={tone}
            aria-pressed={filter === value}
            onClick={() => update({ filter: value })}
          >
            <Icon size={14} />
          </IconButton>
        ))}
      </span>
    </div>
  );
}

function BranchRow({ branch, root, selected }: { branch: Branch; root: string; selected: boolean }) {
  const [over, setOver] = useState(false);
  // only when there's something to push or pull: an empty one would push the tags off the row's end
  const counts =
    branch.upstream && (branch.ahead > 0 || branch.behind > 0) ? (
      <span className={ROW_META}>
        {branch.ahead > 0 && `↑${branch.ahead}`} {branch.behind > 0 && `↓${branch.behind}`}
      </span>
    ) : null;
  const dragProps = {
    draggable: true,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.setData(DRAG_TYPE, branch.name);
      event.dataTransfer.effectAllowed = 'move';
    },
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (event: DragEvent) => {
      setOver(false);
      const from = event.dataTransfer.getData(DRAG_TYPE);
      if (from && from !== branch.name) void dropOn(from, branch.name);
    },
  };
  return (
    <div
      {...listRow(selected, cn(ROW, branch.head && 'font-semibold', DROP))}
      data-part='sidebar-row'
      data-drop={over || undefined}
      onClick={() => select({ kind: 'branch', name: branch.name })}
      onDoubleClick={() => !branch.head && void switchTo(branch.name)}
      onContextMenu={(event) => {
        event.preventDefault();
        void openBranchMenu(event.clientX, event.clientY, branch.name, false);
      }}
      data-branch={branch.name}
      {...dragProps}
    >
      {/* every branch the same icon, the checked-out one in the accent: its PR mark says how it stands */}
      <GitBranch size={13} className={cn('flex-none', branch.head ? 'text-primary' : 'text-muted-foreground')} />
      <span className={ROW_NAME} {...tipAttrs(branch.name, { cut: true })}>
        {branch.name}
      </span>
      {branch.worktree && (
        <span {...tipAttrs(`Checked out in ${worktreeName(root, branch.worktree)}`)}>
          <FolderGit2 size={12} className='text-muted-foreground' />
        </span>
      )}
      {branch.state === 'gone' && (
        <span
          className={GONE}
          aria-label='Gone from origin'
          {...tipAttrs("origin deleted it, and it isn't merged into a Merged-into branch")}
        >
          <CloudOff size={13} />
        </span>
      )}
      {counts}
      {branch.pr && <PrMark pr={branch.pr} stacked={branch.state === 'stacked'} />}
    </div>
  );
}

/** A section header's way to its cleanup: a dot and a count, always shown while there's something to clean. */
function CleanupMark({ part, label, onClick }: { part: string; label: string; onClick: () => void }) {
  return (
    <Button variant='ghost' size='xs' className='gap-1' data-part={part} onClick={onClick}>
      <span className='dot [--dot:var(--risk)]' />
      {label}
    </Button>
  );
}

/** A worktree on two lines: its folder's name, then its branch and commit; a dirty one says so. */
function WorktreeRow({
  tree,
  name,
  selected,
  onOpen,
}: {
  tree: Worktree;
  name: string;
  selected: boolean;
  onOpen: () => void;
}) {
  return (
    <div
      {...listRow(selected, cn(ROW, 'h-[40px]'))}
      data-part='sidebar-row'
      onClick={() => select({ kind: 'worktree', path: tree.path })}
      onDoubleClick={onOpen}
    >
      {tree.prunable ? (
        <span className={GONE} aria-label='Folder gone' {...tipAttrs("Its folder is gone: only git's record is left")}>
          <FolderX size={13} />
        </span>
      ) : (
        <FolderGit2 size={13} className='flex-none text-muted-foreground' />
      )}
      <span className='flex min-w-0 flex-1 flex-col leading-[1.3]'>
        <span className='truncate'>
          {name}
          {tree.current && <span className='text-muted-foreground'> · this one</span>}
        </span>
        <span
          className='truncate text-xs text-muted-foreground'
          {...tipAttrs(`${tree.branch ?? 'detached'} · ${tree.sha.slice(0, 7)}`, { cut: true })}
        >
          {tree.branch ?? 'detached'} · {tree.sha.slice(0, 7)}
          {!tree.current && !tree.main && ` · ${ago(tree.date)}`}
        </span>
      </span>
      {!tree.prunable && !!tree.dirty && (
        <span className={cn(ROW_META, 'text-mod')} {...tipAttrs(plural(tree.dirty, 'changed file'))}>
          ±{tree.dirty}
        </span>
      )}
      {tree.merged && !tree.main && (
        // a worktree row has no PR number to carry the colour, so its merge icon wears it
        <span className='inline-flex flex-none text-breaks' {...tipAttrs('Its branch is merged')}>
          <GitMerge size={13} />
        </span>
      )}
    </div>
  );
}

const PR_ICONS = { open: GitPullRequest, draft: GitPullRequestDraft, merged: GitMerge, closed: GitPullRequestClosed };
const PR_TONES = { open: 'text-add', draft: 'text-muted-foreground', merged: 'text-breaks', closed: 'text-del' };
/** merged, but into a branch outside Merged into: the merged mark, fainter */
const PR_STACKED = 'text-breaks opacity-60';

/** What a PR mark stands for; stacked: merged, but into a branch outside Merged into (hence its fainter mark) */
function prTip(pr: Pr, stacked: boolean): string {
  if (stacked) return `PR ${pr.number} merged into ${pr.base}, which isn't in a Merged-into branch yet`;
  if (pr.state === 'merged') return `PR ${pr.number} merged into ${pr.base}`;
  if (pr.state === 'closed') return `PR ${pr.number} closed`;
  return `${pr.state === 'draft' ? 'Draft PR' : 'PR'} ${pr.number} into ${pr.base}`;
}

/** A PR's icon (its state) and number, no #: a link to it on GitHub, underlined under the pointer. */
export function PrMark({ pr, stacked, className }: { pr: Pr; stacked: boolean; className?: string }) {
  const Icon = PR_ICONS[pr.state];
  return (
    <TextLink
      quiet
      icon={null}
      data-part='pr'
      data-state={stacked ? 'stacked' : pr.state}
      aria-label={`PR ${pr.number}, ${pr.state}`}
      {...tipAttrs(prTip(pr, stacked))}
      className={cn(
        'flex-none gap-1 text-xs font-semibold [&>svg]:text-current',
        PR_TONES[pr.state],
        stacked && PR_STACKED,
        className,
      )}
      onClick={(event) => {
        event.stopPropagation();
        const tab = useStore.getState().app?.active;
        if (tab !== undefined) void call('repo:openPr', tab, pr.number);
      }}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <Icon size={12} />
      {pr.number}
    </TextLink>
  );
}
