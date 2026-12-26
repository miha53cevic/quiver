import { useLens } from '../../store.ts';
import { diffLines, fileProgress } from '../../model/progress.ts';
import { handoff, handoffCount, handoffLabel } from '../../model/realConcerns.ts';
import { ProgressRing } from '@quiver/ui/ProgressRing.tsx';

/** The ring's room at the sidebar's top */
const RING_ROOM = 'px-2 pt-1 pb-3';

/** The top of the sidebar: how many files the reader viewed. */
export function FilesProgress() {
  const { done, total, changed } = useLens((state) => fileProgress(state));
  return (
    <ProgressRing done={done} total={total} label={total === 1 ? 'file viewed' : 'files viewed'} className={RING_ROOM}>
      <DiffLinesLine />
      <ChangedLegend changed={changed} />
      <NotesForAgent />
    </ProgressRing>
  );
}

/** What goes along to the agent, the reader's notes and the review's open findings alike (the review pill copies them). */
function NotesForAgent() {
  const notes = useLens(handoff);
  if (handoffCount(notes) === 0) return null;
  return (
    <span data-part='notes-for-agent' className='text-xs text-muted-foreground'>
      {handoffLabel(notes)} for your agent
    </span>
  );
}

/** How many were viewed, then changed: they count as not viewed again, and this says why. */
function ChangedLegend({ changed }: { changed: number }) {
  if (changed === 0) return null;
  return (
    <span data-part='legend' data-changed='' className='text-xs text-mod'>
      {changed} changed since viewed
    </span>
  );
}

/** The diff's lines added and removed. None when nothing was added or removed (a review of paths, not a diff). */
function DiffLinesLine() {
  const { added, removed } = useLens((state) => diffLines(state));
  if (added === 0 && removed === 0) return null;
  return (
    <span data-part='diff-lines' className='inline-flex items-baseline gap-1 text-xs'>
      <span className='font-mono text-add'>+{added.toLocaleString('en-US')}</span>
      <span className='font-mono text-del'>−{removed.toLocaleString('en-US')}</span>
      <span className='text-faint'>lines</span>
    </span>
  );
}
