// The right pane: what's selected, in full. Uncommitted work (staged and not), a commit, a branch
// (its commits not on its base, the files it changes against it), a worktree, a stash. Every file
// list opens a file's diff under it; a diff over 2000 lines, or a binary file, shows a button
// instead. Read-only: nothing here is edited.

import { getFiletypeFromFileName, preloadHighlighter, type SupportedLanguages } from '@pierre/diffs';
import { PatchDiff } from '@pierre/diffs/react';
import { ChevronRight, CircleCheck, Code, FolderOpen, FolderX, Ghost, PanelTop, Trash2, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type {
  BranchDetail,
  Commit,
  CommitDetail,
  DiffResult,
  DiffSpec,
  FileChange,
  Stash,
  StashDetail,
  StatusDetail,
} from '../../shared/types.ts';
import { isLightColor } from '@quiver/theme';
import { Button } from '@quiver/ui/Button.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { Empty } from '@quiver/ui/Empty.tsx';
import { StatusLetter, type FileStatus } from '@quiver/ui/FileStatus.tsx';
import { ListRow, listRow } from '@quiver/ui/ListRow.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { Pending, Skeleton } from '@quiver/ui/Skeleton.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { askDelete, askDropStash, askRemoveWorktree, openInEditor, select, toggleDetail } from '../actions.ts';
import { call } from '../bridge.ts';
import { ago, plural, short, splitPath, toggled, worktreeName } from '../format.ts';
import { useFront, useStore } from '../store.ts';
import { ROW, ROW_NAME, SCROLL } from './look.ts';
import { SectionHead } from './SectionHead.tsx';

/** What a detail panel shows: Panel, or the Loading stand-in */
const PANEL = 'flex min-h-0 flex-1 flex-col';
/** A panel's head: its title and buttons, its facts under them */
const HEAD = 'flex flex-none flex-col gap-2 border-b border-border p-3';
/** The head's facts: counts and names (bold) in a wrapping line */
const FACTS = 'flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground';
/** A panel's sections, a line between them */
const SECTION = 'border-b border-border py-2 last:border-b-0';
/** A diff's frame: the viewer's own 13px otherwise, so Settings' Code size, or the text's 12px */
const DIFF =
  'border-t border-border [--diffs-font-family:var(--font-code)] [--diffs-font-size:var(--text-code)] [--diffs-line-height:var(--code-line,18px)]';
/** A note in a diff's place */
const NOTE = cn(DIFF, 'flex items-center gap-2 p-3 text-xs text-muted-foreground');

/** git's letter, for StatusLetter's colour: U untracked, T type changed, C copied, X unknown */
const GIT_STATUS: Record<string, FileStatus> = {
  A: 'added',
  '?': 'added',
  U: 'added',
  M: 'modified',
  T: 'modified',
  D: 'deleted',
  R: 'renamed',
  C: 'renamed',
  X: 'excluded',
};
import { PrMark } from './Sidebar.tsx';

export function Detail() {
  const { selection, snapshot } = useFront();
  if (!snapshot) return null;
  if (!selection) {
    return (
      <Empty ghost='rows' title='Nothing picked'>
        Pick a commit, a branch, a worktree or a stash to see it here.
      </Empty>
    );
  }
  switch (selection.kind) {
    case 'wip':
      return <WipPanel key='wip' />;
    case 'commit':
      return <CommitPanel sha={selection.sha} />;
    case 'branch':
      return <BranchPanel name={selection.name} />;
    case 'worktree':
      return <WorktreePanel key={selection.path} path={selection.path} />;
    case 'stash':
      return <StashPanel sha={selection.sha} />;
  }
}

/** How long a load may take before the panel it replaces dims: most are done before then */
const SLOW_AFTER = 150;

interface Loaded<T> {
  /** The last value loaded, kept while the next one loads; undefined: nothing loaded yet; null: it failed */
  value: T | null | undefined;
  /** Whether `value` is for the deps given now, not for the ones before */
  current: boolean;
  /** The deps changed and their value has taken longer than SLOW_AFTER */
  slow: boolean;
}

/**
 * Loads something for the front tab, again whenever the snapshot changes (an agent moved things) unless
 * `fixed` (a commit never changes). The panel keeps showing what it has while the next one loads (dimmed once
 * it's slow), so clicking from commit to commit never flashes a skeleton.
 */
function useLoad<T>(load: (tab: number) => Promise<T>, deps: unknown[], fixed = false): Loaded<T> {
  const { active, snapshot } = useFront();
  const key = JSON.stringify(deps);
  const [loaded, setLoaded] = useState<{ key: string; value: T | null } | null>(null);
  const [slowKey, setSlowKey] = useState<string | null>(null);
  useEffect(() => {
    if (active === null) return;
    let live = true;
    const timer = setTimeout(() => live && setSlowKey(key), SLOW_AFTER);
    load(active).then(
      (value) => live && setLoaded({ key, value }),
      () => live && setLoaded({ key, value: null }),
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [active, fixed ? null : snapshot, key]);
  const current = loaded?.key === key;
  return { value: loaded?.value, current, slow: !current && slowKey === key };
}

/** A panel's content: `stale` dims it (the next one is slow to come) */
function Panel({ stale, children }: { stale?: boolean; children: ReactNode }) {
  return (
    <div
      data-part='detail-panel'
      data-stale={stale || undefined}
      className={cn(PANEL, '[transition:opacity_var(--motion)] data-stale:opacity-55')}
    >
      {children}
    </div>
  );
}

function Head({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={HEAD}>
      <div className='flex min-w-0 items-center gap-2'>
        <span data-part='detail-title' className='min-w-0 flex-1 truncate text-sm font-semibold'>
          {title}
        </span>
        {actions}
        <IconButton
          label='Close'
          tip={false}
          shortcut='⌘I'
          size='xs'
          tipSide='end'
          onClick={() => (select(null), toggleDetail())}
        >
          <X size={14} />
        </IconButton>
      </div>
      {children}
    </div>
  );
}

/** Widths for the skeleton's file names */
const FILE_WIDTHS = ['52%', '68%', '41%', '60%', '47%'];

/** A file list on its way: a row per file, its status letter and its name. */
const FileRowsSkeleton = () =>
  FILE_WIDTHS.map((width, index) => (
    <div key={index} className='flex h-[26px] items-center gap-2 px-3'>
      <Skeleton size='icon' className='size-3' />
      <Skeleton width={width} />
      <Skeleton width='36px' className='ml-auto' />
    </div>
  ));

const FilesSkeleton = () => (
  <Pending label='Reading the files' className='pt-2'>
    <FileRowsSkeleton />
  </Pending>
);

/** A whole panel on its way, when nothing about it is known yet (a commit not in the graph's loaded rows) */
const Loading = () => (
  <Pending label='Reading' className={PANEL}>
    <div className={HEAD}>
      <Skeleton width='70%' className='h-[0.9em]' />
      <Skeleton width='45%' />
    </div>
    <div className='pt-2'>
      <FileRowsSkeleton />
    </div>
  </Pending>
);
const Gone = ({ what }: { what: string }) => (
  <Empty icon={<Ghost />} title='Gone'>
    That {what} isn't there any more.
  </Empty>
);

// ---- panels ----

function WipPanel() {
  const { value: status } = useLoad<StatusDetail>((tab) => call('repo:status', tab, null), []);
  return (
    <>
      <Head
        title='Uncommitted changes'
        actions={
          <IconButton label='Open in editor' size='xs' onClick={() => void openInEditor(null, null)}>
            <Code size={14} />
          </IconButton>
        }
      >
        {/* its line is there from the start, unseen until it's read, so the files under it don't move */}
        <div className={cn(FACTS, !status && 'invisible')}>
          <span>
            <b className='font-medium text-foreground'>{status?.staged.length ?? 0}</b> staged
          </span>
          <span>
            <b className='font-medium text-foreground'>{status?.unstaged.length ?? 0}</b> not staged
          </span>
        </div>
      </Head>
      <div className={SCROLL}>
        {status === undefined ? <FilesSkeleton /> : status && <StatusLists status={status} cwd={undefined} />}
      </div>
    </>
  );
}

function StatusLists({ status, cwd }: { status: StatusDetail; cwd: string | undefined }) {
  if (!status.staged.length && !status.unstaged.length) {
    return (
      <Empty icon={<CircleCheck />} title='Clean'>
        Nothing uncommitted.
      </Empty>
    );
  }
  return (
    <>
      {status.staged.length > 0 && (
        <FileList
          title='Staged'
          files={status.staged}
          folder={cwd ?? null}
          spec={(file) => ({ kind: 'staged', path: file.path, cwd })}
        />
      )}
      {status.unstaged.length > 0 && (
        <FileList
          title='Not staged'
          files={status.unstaged}
          folder={cwd ?? null}
          spec={(file) => ({ kind: 'unstaged', path: file.path, untracked: file.status === '?', cwd })}
        />
      )}
    </>
  );
}

/** A commit as the graph's rows have it, for its panel before its detail is read; null: not in the rows loaded */
function useGraphCommit(sha: string): Commit | null {
  return useStore((state) => {
    const active = state.app?.active;
    const rows = active === undefined ? undefined : state.graphs[active]?.rows;
    return rows?.find((row) => row.commit.sha === sha)?.commit ?? null;
  });
}

function CommitPanel({ sha }: { sha: string }) {
  const { value: detail, slow } = useLoad<CommitDetail | null>((tab) => call('repo:commit', tab, sha), [sha], true);
  const known = useGraphCommit(sha);
  // nothing read yet: the header from the graph's row, so only the files wait
  if (detail === undefined) return known ? <CommitView commit={known} detail={null} /> : <Loading />;
  if (!detail) return <Gone what='commit' />;
  return <CommitView commit={detail.commit} detail={detail} stale={slow} />;
}

interface ViewProps<T> {
  /** null: not read yet */
  detail: T | null;
  stale?: boolean;
}

function CommitView({ commit, detail, stale }: ViewProps<CommitDetail> & { commit: Commit }) {
  const avatars = useStore((state) => state.app?.avatars ?? {});
  const body = detail ? detail.message.slice(commit.subject.length).trim() : '';
  const login = avatars[commit.email.toLowerCase()];
  return (
    <Panel stale={stale}>
      <Head title={commit.subject}>
        <div className={FACTS}>
          <CopyCommand quiet command={commit.sha} shown={short(commit.sha)} />
          <span>
            <b className='font-medium text-foreground'>{commit.author}</b>
            {/* the login only when it says more than the name */}
            {login && login.toLowerCase() !== commit.author.toLowerCase() && <> · @{login}</>}
          </span>
          <span>{ago(commit.date)}</span>
          {commit.parents.length > 1 && <span>merge of {commit.parents.map(short).join(' + ')}</span>}
        </div>
      </Head>
      <div className={SCROLL}>
        {body && (
          <div className={cn(SECTION, 'px-3')}>
            <p className='m-0 text-xs whitespace-pre-wrap [overflow-wrap:anywhere]'>{body}</p>
          </div>
        )}
        {detail ? (
          <FileList
            key={commit.sha}
            title={plural(detail.files.length, 'file')}
            files={detail.files}
            folder={null}
            spec={(file) => ({ kind: 'commit', sha: commit.sha, path: file.path })}
          />
        ) : (
          <FilesSkeleton />
        )}
      </div>
    </Panel>
  );
}

function BranchPanel({ name }: { name: string }) {
  const { snapshot } = useFront();
  const {
    value: detail,
    current,
    slow,
  } = useLoad<BranchDetail | null>((tab) => call('repo:branch', tab, name), [name]);
  // the branch before stays on screen, whole, until this one's detail is read
  const shown = !current && detail ? detail.name : name;
  const branch = snapshot?.branches.find((entry) => entry.name === shown);
  if (!branch) return <Gone what='branch' />;
  // the row already says the rest (upstream, PR, worktree, gone?): the panel adds only how far it is from its base
  const base = detail ? detail.base.replace(/^origin\//, '') : '';
  // why this base: an open PR's target wins over Compare with, which the panel would otherwise leave unsaid
  const pr = branch.pr;
  const fromPr = !!pr && (pr.state === 'open' || pr.state === 'draft') && !!detail && pr.base === detail.base;
  const baseName = <span {...tipAttrs(fromPr ? `PR ${pr!.number}'s target` : 'Compare with')}>{base}</span>;
  return (
    <Panel stale={slow}>
      <Head
        title={branch.name}
        actions={
          <>
            {branch.pr && <PrMark pr={branch.pr} stacked={branch.state === 'stacked'} />}
            <IconButton
              label='Delete branch…'
              tip={false}
              size='xs'
              disabled={branch.head}
              onClick={() => void askDelete(branch.name)}
            >
              <Trash2 size={14} className='text-destructive' />
            </IconButton>
          </>
        }
      />
      <div className={SCROLL}>
        {detail === undefined ? (
          <FilesSkeleton />
        ) : !detail ? (
          <Gone what='branch' />
        ) : (
          <>
            <Section
              title={<>Commits not on {baseName}</>}
              meta={
                <>
                  <span className='text-foreground'>{detail.commits.length}</span>
                  {detail.behindBase > 0 && (
                    <>
                      {' · '}
                      <span className='text-foreground'>{detail.behindBase}</span> behind
                    </>
                  )}
                </>
              }
            >
              {detail.commits.length === 0 && <Empty className='py-2'>None: every commit is on {base}.</Empty>}
              {detail.commits.map((commit) => (
                <ListRow
                  key={commit.sha}
                  data-part='commit-row'
                  className={cn(ROW, 'h-auto min-h-7 w-[calc(100%-16px)]')}
                  onClick={() => select({ kind: 'commit', sha: commit.sha })}
                >
                  <span className='font-mono text-xs text-faint'>{short(commit.sha)}</span>
                  <span className={ROW_NAME} {...tipAttrs(commit.subject, { cut: true })}>
                    {commit.subject}
                  </span>
                  {commit.onBaseAs !== null && (
                    <span {...tipAttrs(`The same change is on ${detail.base} as ${short(commit.onBaseAs)}`)}>
                      <Tag color='var(--add)' data-part='on-base'>
                        on {base} as {short(commit.onBaseAs)}
                      </Tag>
                    </span>
                  )}
                  {commit.pickedFrom && (
                    <span {...tipAttrs(`Cherry-picked from ${commit.pickedFrom}`)}>
                      <Tag data-part='picked-from'>from {short(commit.pickedFrom)}</Tag>
                    </span>
                  )}
                </ListRow>
              ))}
            </Section>
            <FileList
              key={detail.name}
              title={<>Changes vs {baseName}</>}
              meta={
                <>
                  <span className='text-foreground'>{plural(detail.files.length, 'file')}</span>
                  {' · '}
                  <span className='text-add'>+{detail.add}</span> <span className='text-del'>−{detail.del}</span>
                </>
              }
              files={detail.files}
              folder={null}
              spec={(file) => ({ kind: 'branch', base: detail.base, branch: detail.name, path: file.path })}
            />
          </>
        )}
      </div>
    </Panel>
  );
}

function WorktreePanel({ path }: { path: string }) {
  const { snapshot, active } = useFront();
  const tree = snapshot?.worktrees.find((entry) => entry.path === path);
  const { value: status } = useLoad<StatusDetail | null>(
    (tab) => (tree && !tree.prunable ? call('repo:status', tab, path) : Promise.resolve(null)),
    [path],
  );
  if (!tree || !snapshot || active === null) return <Gone what='worktree' />;
  const name = tree.main ? snapshot.name : worktreeName(snapshot.root, tree.path);
  return (
    <>
      <Head
        title={name}
        actions={
          <>
            <IconButton
              label='Reveal in Finder'
              size='xs'
              disabled={tree.prunable}
              onClick={() => void call('repo:reveal', active, tree.path)}
            >
              <FolderOpen size={14} />
            </IconButton>
            <IconButton
              label='Open as tab'
              size='xs'
              disabled={tree.current || tree.prunable}
              onClick={() => void call('repo:openWorktree', active, tree.path)}
            >
              <PanelTop size={14} />
            </IconButton>
            <IconButton
              label='Open in editor'
              size='xs'
              disabled={tree.prunable}
              onClick={() => void openInEditor(tree.path, null)}
            >
              <Code size={14} />
            </IconButton>
            <IconButton
              label='Remove worktree…'
              tip={false}
              size='xs'
              disabled={tree.main || tree.current}
              onClick={() => void askRemoveWorktree(tree.path)}
            >
              <Trash2 size={14} className='text-destructive' />
            </IconButton>
          </>
        }
      >
        <div className={FACTS}>
          <span>
            <b className='font-medium text-foreground'>{tree.branch ?? 'detached'}</b> at{' '}
            <span className='font-mono'>{short(tree.sha)}</span>
          </span>
          {tree.prunable ? (
            <span className='text-risk'>folder gone</span>
          ) : (
            <span>{tree.dirty ? plural(tree.dirty, 'changed file') : 'clean'}</span>
          )}
          {tree.merged && !tree.main && <span className='text-ren'>merged</span>}
          {tree.locked && <span>locked</span>}
          {tree.current && <span>open in this tab</span>}
        </div>
      </Head>
      <div className={SCROLL}>
        {tree.prunable ? (
          <Empty icon={<FolderX />} title='Folder gone'>
            Only git's record of it is left. Worktree cleanup prunes it.
          </Empty>
        ) : status === undefined ? (
          <FilesSkeleton />
        ) : (
          status && <StatusLists status={status} cwd={tree.path} />
        )}
      </div>
    </>
  );
}

function StashPanel({ sha }: { sha: string }) {
  const { value: detail, slow } = useLoad<StashDetail | null>((tab) => call('repo:stash', tab, sha), [sha]);
  const { snapshot } = useFront();
  const known = snapshot?.stashes.find((stash) => stash.sha === sha) ?? null;
  // nothing read yet: the header from the snapshot's stashes, so only the files wait
  if (detail === undefined) return known ? <StashView stash={known} detail={null} /> : <Loading />;
  if (!detail) return <Gone what='stash' />;
  return <StashView stash={detail.stash} detail={detail} stale={slow} />;
}

function StashView({ stash, detail, stale }: ViewProps<StashDetail> & { stash: Stash }) {
  return (
    <Panel stale={stale}>
      <Head
        title={stash.message}
        actions={
          <IconButton label='Drop stash…' tip={false} size='xs' onClick={() => askDropStash(stash.sha)}>
            <Trash2 size={14} className='text-destructive' />
          </IconButton>
        }
      >
        <div className={FACTS}>
          <span className='font-mono'>stash@{`{${stash.index}}`}</span>
          {stash.branch && (
            <span>
              on <b className='font-medium text-foreground'>{stash.branch}</b>
            </span>
          )}
          <span>{ago(stash.date)}</span>
        </div>
      </Head>
      <div className={SCROLL}>
        {detail ? (
          <FileList
            key={stash.sha}
            title={plural(detail.files.length, 'file')}
            files={detail.files}
            folder={null}
            spec={(file) => ({ kind: 'stash', index: stash.index, path: file.path })}
          />
        ) : (
          <FilesSkeleton />
        )}
      </div>
    </Panel>
  );
}

// ---- files and diffs ----

function Section({ title, meta, children }: { title: ReactNode; meta?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div data-part='detail-section' className={SECTION}>
      <SectionHead title={title} open={open} onToggle={() => setOpen(!open)} className='pt-1'>
        {meta && <span className='px-1 text-xs text-muted-foreground'>{meta}</span>}
      </SectionHead>
      {open && children}
    </div>
  );
}

interface FileListProps {
  title: ReactNode;
  meta?: ReactNode;
  files: FileChange[];
  /** The worktree these files are in, for Open in editor; null: this tab's folder */
  folder: string | null;
  spec: (file: FileChange) => DiffSpec;
}

/** The grammars asked for in this window: each loads once */
const preloaded = new Set<SupportedLanguages>(['text']);

/**
 * Loads the grammars of a list's files while the window is idle. Without its grammar loaded, a diff draws
 * nothing until it is, so the first diff of each language would wait for it after the click.
 */
function preloadGrammars(paths: string[]): void {
  const langs = [...new Set(paths.map(getFiletypeFromFileName))].filter((lang) => !preloaded.has(lang));
  if (!langs.length) return;
  for (const lang of langs) preloaded.add(lang);
  requestIdleCallback(() => void preloadHighlighter({ themes: ['github-light', 'github-dark'], langs }));
}

function FileList({ title, meta, files, folder, spec }: FileListProps) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  useEffect(() => preloadGrammars(files.map((file) => file.path)), [files]);
  const toggle = (path: string) => setOpen((now) => toggled(now, path));
  return (
    <Section title={title} meta={meta}>
      {files.map((file) => {
        const { name, folder: dir } = splitPath(file.path);
        const shown = open.has(file.path);
        return (
          <div key={file.path}>
            <div
              {...listRow(shown, cn(ROW, 'group/file'))}
              data-part='file'
              data-path={file.path}
              onClick={() => toggle(file.path)}
            >
              <ChevronRight size={12} className={cn('caret flex-none text-muted-foreground', shown && 'open')} />
              <StatusLetter
                status={GIT_STATUS[file.status] ?? 'modified'}
                letter={file.status === '?' ? 'U' : file.status}
              />
              <span
                className={ROW_NAME}
                {...(file.oldPath ? tipAttrs(`${file.oldPath} → ${file.path}`) : tipAttrs(file.path, { cut: true }))}
              >
                {name} {dir && <span className='text-muted-foreground'>{dir}</span>}
              </span>
              {/* before the counts, so they keep the right edge in line with the section's total */}
              {/* a row's own button: under the pointer, or once the keyboard is on it */}
              <IconButton
                className='opacity-0 group-hover/file:opacity-100 focus-visible:opacity-100'
                size='xs'
                label='Open in editor'
                onClick={(event) => {
                  event.stopPropagation();
                  void openInEditor(folder, file.status === 'D' ? null : file.path);
                }}
              >
                <Code size={13} />
              </IconButton>
              {(file.add !== null || file.del !== null) && (
                <span className='flex-none text-xs tabular-nums'>
                  {file.add !== null && <span className='text-add'>+{file.add}</span>}{' '}
                  {file.del !== null && <span className='text-del'>−{file.del}</span>}
                </span>
              )}
            </div>
            {shown && (
              <FileDiff spec={spec(file)} folder={folder} path={file.path} lines={(file.add ?? 0) + (file.del ?? 0)} />
            )}
          </div>
        );
      })}
    </Section>
  );
}

interface FileDiffProps {
  spec: DiffSpec;
  folder: string | null;
  path: string;
  /** Lines added and removed, for the skeleton's size (0: unknown) */
  lines: number;
}

function FileDiff({ spec, folder, path, lines }: FileDiffProps) {
  const { active, snapshot } = useFront();
  const light = useStore((state) => (state.app ? isLightColor(state.app.theme.bg) : false));
  const [whole, setWhole] = useState(false);
  /** 'failed': the call itself failed */
  const [diff, setDiff] = useState<DiffResult | 'failed' | null>(null);
  // the highlighter draws the diff a moment after it's read (the first in a window: once it has loaded)
  const [drawn, setDrawn] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(spec);
  useEffect(() => {
    if (active === null) return;
    let live = true;
    call('repo:diff', active, spec, whole).then(
      (result) => live && setDiff(result),
      () => live && setDiff('failed'),
    );
    return () => {
      live = false;
    };
  }, [active, key, whole, spec.kind === 'unstaged' || spec.kind === 'staged' ? snapshot : null]);
  // a layout effect, and flushSync below: the skeleton goes and the diff shows in the same frame
  useLayoutEffect(() => {
    const element = wrap.current;
    if (!element || drawn) return;
    // more than the wrapper's own top border: the diff's rows are there
    const ready = () => element.offsetHeight > 2;
    if (ready()) return setDrawn(true);
    const observer = new ResizeObserver(() => ready() && flushSync(() => setDrawn(true)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [diff, drawn]);
  // a note in place of the diff: it failed, binary, too large to show at once, or nothing changed in the text
  if (diff === 'failed')
    return (
      <div data-part='diff-note' className={NOTE}>
        Couldn't read this diff.
      </div>
    );
  if (diff?.reason === 'binary')
    return (
      <div data-part='diff-note' className={NOTE}>
        Binary file: no text diff.
        <Button size='xs' onClick={() => void openInEditor(folder, path)}>
          Open in editor
        </Button>
      </div>
    );
  if (diff?.reason === 'large' && !whole)
    return (
      <div data-part='diff-note' className={NOTE}>
        A large diff ({diff.lines.toLocaleString()} lines).
        <Button size='xs' onClick={() => setWhole(true)}>
          Show it
        </Button>
      </div>
    );
  if (diff && !diff.patch)
    return (
      <div data-part='diff-note' className={NOTE}>
        No changes in the text (mode or whitespace only).
      </div>
    );
  return (
    // until it's drawn, the diff is measured out of the flow, so it never shows beside the skeleton. The
    // skeleton keeps its place from the read to the drawing: mounting it again would start its wait over
    <div className={drawn ? undefined : 'relative'}>
      {!drawn && (
        <Pending label='Reading the diff'>
          <DiffSkeleton lines={lines} />
        </Pending>
      )}
      {diff?.patch && (
        // drawn but not shown yet: still measured, so its height says when the highlighter is done
        <div className={cn(DIFF, !drawn && 'invisible absolute inset-x-0 top-0')} ref={wrap}>
          <PatchDiff
            patch={diff.patch}
            disableWorkerPool
            options={{
              theme: { light: 'github-light', dark: 'github-dark' },
              themeType: light ? 'light' : 'dark',
              diffStyle: 'unified',
              overflow: 'wrap',
              disableFileHeader: true,
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Widths for the skeleton's lines, in turn */
const SKELETON_LINES = ['72%', '55%', '84%', '38%', '66%', '47%'];
/** The skeleton of a longer diff stops here */
const SKELETON_MAX = 30;

/** A diff on its way: a row as tall as the diff's own for each line it changes, so what's under it hardly moves */
function DiffSkeleton({ lines }: { lines: number }) {
  const count = Math.min(lines || SKELETON_LINES.length, SKELETON_MAX);
  return (
    // py-2: the room the diff leaves over its first line and under its last
    <div className='flex flex-col border-t border-border px-3 py-2' aria-hidden='true'>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className='flex h-(--code-line,18px) items-center gap-3'>
          <Skeleton width='18px' />
          <Skeleton width={SKELETON_LINES[index % SKELETON_LINES.length]} />
        </span>
      ))}
    </div>
  );
}
