import type { ReactNode } from 'react';
import { Check, Pencil } from 'lucide-react';
import clsx from 'clsx';
import type { PlacedNote } from '../../../cli-app/notes/place.ts';
import type { ReaderNote } from '../../../cli-app/notes/store.ts';
import { useLens } from '../../store.ts';
import { isBusy } from '../../model/status.ts';
import { editNote, resolveNote } from '../../actions/notes.ts';
import type { SignalId } from '../../store.ts';
import { SignalIcon } from '../SignalIcon.tsx';
import { Button } from '@quiver/ui/Button.tsx';

/** What the note's top line says after its kind: where it stands. */
function noteState(placed: PlacedNote | null): string {
  if (!placed) return 'outdated: its lines are gone';
  if (placed.changed) return 'the line changed since';
  return 'goes along to your agent';
}

/**
 * A note under its line, like a review comment: the reader's notes and the agent's findings are
 * the same card, in the kind's signal color (--k). Past the gutter, to where the code
 * starts. One whose lines aren't there as they were is likely dealt with.
 */
export const LINE_NOTE =
  'group/note mt-1 mr-5 mb-2 ml-22 max-w-[76ch] rounded-[0_var(--radius-md)_var(--radius-md)_0] border border-l-[3px] border-tone-line [--tone:var(--k,var(--input))] border-l-(--k,var(--input)) bg-card px-3 pt-1 pb-2 font-sans text-xs/[1.45] whitespace-normal text-foreground data-changed:opacity-75 data-changed:focus-within:opacity-100 data-changed:hover:opacity-100';

/** A kind as a card's top line names it */
const KIND_WORD: Record<SignalId, string> = {
  bug: 'bug',
  risk: 'risk',
  question: 'question',
  breaks: 'breaks callers',
};

/**
 * A card's top line, the reader's note and the agent's finding alike: its kind, where it stands, and
 * its buttons at the end. One component, so the two cards can't drift apart.
 */
export function NoteHeader({ kind, meta, children }: { kind: SignalId; meta: string; children: ReactNode }) {
  return (
    <div className='mb-1 flex flex-wrap items-center gap-x-2 gap-y-1'>
      <b className='inline-flex items-center gap-1 text-(--k,var(--input)) eyebrow'>
        <SignalIcon signal={kind} /> {KIND_WORD[kind]}
      </b>
      <span data-part='rn-meta' className='min-w-0 font-mono text-xs text-muted-foreground'>
        {meta}
      </span>
      <span className='ml-auto inline-flex flex-wrap items-center gap-1'>{children}</span>
    </div>
  );
}

export function NoteCard({ note, placed }: { note: ReaderNote; placed: PlacedNote | null }) {
  const busy = useLens((state) => isBusy(state, 'note'));
  return (
    <div
      data-part='line-note'
      data-changed={!placed || placed.changed || undefined}
      className={clsx(LINE_NOTE, 'k-' + note.kind)}
      data-note={note.id}
    >
      <NoteHeader kind={note.kind} meta={noteState(placed)}>
        {placed && (
          <Button variant='ghost' size='xs' data-part='rn-edit' onClick={() => editNote(note)}>
            <Pencil size={11} /> Edit
          </Button>
        )}
        <Button size='xs' data-part='rn-resolve' disabled={busy} onClick={() => void resolveNote(note)}>
          <Check size={11} /> Resolve
        </Button>
      </NoteHeader>
      <div data-part='rn-text' className='[overflow-wrap:anywhere] whitespace-pre-wrap'>
        {note.text}
      </div>
    </div>
  );
}
