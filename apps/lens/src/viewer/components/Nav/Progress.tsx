import { Copy } from 'lucide-react';
import { useLens } from '../../store.ts';
import { diffLines, fileProgress } from '../../model/progress.ts';
import { handoff, panelCopies } from '../../model/realConcerns.ts';
import { copyForAgent } from '../../actions/notes.ts';
import { plural } from '../../shared.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { CopiedLabel } from '@quiver/ui/CopyCommand.tsx';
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

/**
 * The reader's notes for the agent, and the copy that hands them over. Once a finding is marked Real,
 * the review panel's copy does that, with the findings too.
 */
function NotesForAgent() {
  const notes = useLens((state) => (panelCopies(state) ? null : handoff(state)));
  const copied = useLens((state) => state.handoffCopied);
  if (!notes || notes.notes.length === 0) return null;
  return (
    <span
      data-part='notes-for-agent'
      className='inline-flex flex-wrap items-center gap-1 text-xs text-muted-foreground'
    >
      {plural(notes.notes.length, 'note')} for your agent
      <Button
        variant='ghost'
        size='xs'
        id='notes-copy'
        data-copied={copied ? '' : undefined}
        className={copied ? 'text-add' : undefined}
        onClick={(event) => void copyForAgent(notes, event.currentTarget)}
      >
        <CopiedLabel copied={copied} size={11}>
          <Copy size={11} /> Copy
        </CopiedLabel>
      </Button>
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
