// The two cleanups, the only dialogs left: each is a list with a tick per row, too tall for the
// bar (Bar.tsx), where every other question is asked. Cancel is focused; the red button names the action.

import { Sparkles } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@quiver/ui/Button.tsx';
import { Checkbox } from '@quiver/ui/Choice.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';
import { Choice } from '@quiver/ui/Choice.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { Skeleton } from '@quiver/ui/Skeleton.tsx';
import { closeDialog, write } from '../actions.ts';
import { call } from '../bridge.ts';
import { plural, toggled, worktreeName } from '../format.ts';
import { useFront, useStore, type Dialog } from '../store.ts';

export function Dialogs() {
  return (
    <>
      <BranchCleanup />
      <WorktreeCleanup />
    </>
  );
}

/**
 * The keys ticked in a list, and a setter for one of them. They start over, as the list says, each time a
 * list comes (set while rendering, so the first frame already has them), and so does `fresh`.
 */
function useTicked<T>(list: T | null | undefined, initial: (list: T) => string[], fresh: () => void) {
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [seen, setSeen] = useState(list);
  if (list !== seen) {
    setSeen(list);
    setTicked(new Set(list ? initial(list) : []));
    fresh();
  }
  const tick = (key: string, on: boolean) => setTicked((now) => toggled(now, key, on));
  return { ticked, tick };
}

interface CleanupProps {
  part: Dialog['kind'];
  title: string;
  description: string;
  /** The line under "Nothing to clean up": what none of them is */
  none: string;
  /** The red button's words, for how many are ticked */
  go: string;
  count: number;
  onGo: () => void;
  /** null: still looking */
  rows: ReactNode[] | null;
  skipped: string[];
  /** Under the list: a warning, an option */
  children?: ReactNode;
}

function Cleanup({ part, title, description, none, go, count, onGo, rows, skipped, children }: CleanupProps) {
  const open = useStore((state) => state.dialog?.kind === part);
  return (
    <Modal
      open={open}
      onClose={closeDialog}
      part={part}
      width='md'
      title={title}
      description={description}
      footer={
        <>
          <Button data-autofocus onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='danger' disabled={!count} onClick={onGo}>
            {go}
          </Button>
        </>
      }
    >
      {!rows ? (
        <div className='flex flex-col gap-1' aria-label='Looking'>
          {['40%', '55%', '33%'].map((width) => (
            <div key={width} className='flex items-center gap-3 px-3 py-2'>
              <Skeleton size='icon' />
              <div className='flex flex-1 flex-col gap-2'>
                <Skeleton width={width} />
                <Skeleton width='60%' />
              </div>
            </div>
          ))}
        </div>
      ) : !rows.length ? (
        <Empty icon={<Sparkles />} title='Nothing to clean up' className='py-6'>
          {none}
        </Empty>
      ) : (
        <div className='flex flex-col gap-1'>{rows}</div>
      )}
      {skipped.length > 0 && (
        <details className='text-xs text-muted-foreground' data-part='cleanup-skipped'>
          <summary className='cursor-pointer'>{skipped.length} not offered</summary>
          <ul className='m-0 mt-1 list-disc pl-4'>
            {skipped.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}
      {children}
      <div className='pb-2' />
    </Modal>
  );
}

function BranchCleanup() {
  const dialog = useStore((state) => (state.dialog?.kind === 'branch-cleanup' ? state.dialog : null));
  const preview = dialog?.preview;
  const { active, snapshot } = useFront();
  const [remote, setRemote] = useState(false);
  const { ticked, tick } = useTicked(
    preview,
    (list) => list.branches.filter((candidate) => candidate.ticked).map((candidate) => candidate.name),
    () => setRemote(false),
  );
  const run = () => {
    if (active === null) return;
    closeDialog();
    void write(active, `Deleting ${plural(ticked.size, 'branch', 'branches')}…`, () =>
      call('repo:cleanBranches', active, [...ticked], remote),
    );
  };
  const anyOnOrigin = preview?.branches.some((candidate) => candidate.onOrigin && ticked.has(candidate.name));
  return (
    <Cleanup
      part='branch-cleanup'
      title='Clean up branches'
      description='Merged, stacked, or deleted on origin.'
      none='No branch here is merged, stacked or gone from origin.'
      go={`Delete ${ticked.size}`}
      count={ticked.size}
      onGo={run}
      skipped={preview?.skipped ?? []}
      rows={
        preview?.branches.map((candidate) => (
          <Choice
            key={candidate.name}
            type='checkbox'
            checked={ticked.has(candidate.name)}
            onChange={(on) => tick(candidate.name, on)}
            label={
              <>
                <span className='font-mono'>{candidate.name}</span>
                {candidate.pr !== null && <span className='font-normal text-muted-foreground'>PR #{candidate.pr}</span>}
              </>
            }
            hint={
              candidate.reason +
              (candidate.worktree
                ? ` · worktree ${snapshot ? worktreeName(snapshot.root, candidate.worktree) : candidate.worktree} goes too`
                : '')
            }
            meta={
              candidate.lost.length > 0 ? (
                <span className='text-risk'>{plural(candidate.lost.length, 'commit')} only here</span>
              ) : undefined
            }
          />
        )) ?? null
      }
    >
      {anyOnOrigin && (
        <Checkbox checked={remote} onChange={setRemote}>
          Also on origin
        </Checkbox>
      )}
    </Cleanup>
  );
}

function WorktreeCleanup() {
  const dialog = useStore((state) => (state.dialog?.kind === 'worktree-cleanup' ? state.dialog : null));
  const list = dialog?.preview;
  const { active, snapshot } = useFront();
  const [branches, setBranches] = useState(false);
  const { ticked, tick } = useTicked(
    list,
    (found) => found.worktrees.filter((candidate) => candidate.ticked).map((candidate) => candidate.path),
    () => setBranches(false),
  );
  const run = () => {
    if (active === null) return;
    closeDialog();
    void write(active, `Removing ${plural(ticked.size, 'worktree')}…`, () =>
      call('repo:cleanWorktrees', active, [...ticked], branches),
    );
  };
  return (
    <Cleanup
      part='worktree-cleanup'
      title='Clean up worktrees'
      description='Merged, or their folder is gone.'
      none='No worktree here is merged or missing its folder.'
      go={`Remove ${ticked.size}`}
      count={ticked.size}
      onGo={run}
      skipped={list?.skipped ?? []}
      rows={
        list?.worktrees.map((candidate) => (
          <Choice
            key={candidate.path}
            type='checkbox'
            checked={ticked.has(candidate.path)}
            onChange={(on) => tick(candidate.path, on)}
            label={
              <>
                <span className='font-mono'>
                  {snapshot ? worktreeName(snapshot.root, candidate.path) : candidate.path}
                </span>
                {candidate.branch && <span className='font-normal text-muted-foreground'>{candidate.branch}</span>}
              </>
            }
            hint={candidate.reason}
          />
        )) ?? null
      }
    >
      {list?.worktrees.some((candidate) => candidate.branch && ticked.has(candidate.path)) && (
        <Checkbox checked={branches} onChange={setBranches}>
          Also delete their branches
        </Checkbox>
      )}
    </Cleanup>
  );
}
