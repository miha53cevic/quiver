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
import { IconButton } from '@quiver/ui/IconButton.tsx';

/** What the note's top line says after its kind: who wrote it, and where it stands when that's unusual. */
function noteState(placed: PlacedNote | null): string {
  if (!placed) return 'You · outdated: its lines are gone';
  if (placed.changed) return 'You · line changed since';
  return 'You';
}

/**
 * A note under its line, like a review comment: the reader's notes and the agent's findings are the same card, a
 * Card's ring with the kind's signal color (--k) as a thin bar inside its left edge. Past the gutter, to where the
 * code starts. One whose lines aren't there as they were is likely dealt with: faded until pointed at.
 */
export const LINE_NOTE =
  'group/note relative mt-1 mr-5 mb-2 ml-22 max-w-[76ch] rounded-lg bg-card py-2 pr-2 pl-5 font-sans whitespace-normal text-foreground ring-1 ring-foreground/10 [--tone:var(--k,var(--input))] before:absolute before:inset-y-2 before:left-2 before:w-0.5 before:rounded-full before:bg-(--k,var(--input)) focus-within:ring-ring/50 data-changed:opacity-75 data-changed:focus-within:opacity-100 data-changed:hover:opacity-100';

/** A card's text: what the reader came to read, a step above its top line */
export const NOTE_TEXT = 'pr-2 pb-1 text-sm/relaxed [overflow-wrap:anywhere] whitespace-pre-wrap';

/**
 * A card's buttons, at the end of its top line: shown while it's pointed at or holds focus (a tab to the card
 * shows them), so a file of findings isn't a column of buttons. `always` for one that must be seen (a dismissed
 * finding's Restore).
 */
export function NoteActions({ always = false, children }: { always?: boolean; children: ReactNode }) {
  return (
    <span
      className={clsx(
        'ml-auto inline-flex items-center gap-1',
        !always &&
          'opacity-0 [transition:opacity_var(--motion)] group-focus-within/note:opacity-100 group-hover/note:opacity-100',
      )}
    >
      {children}
    </span>
  );
}

/** A kind as a card's top line names it */
const KIND_WORD: Record<SignalId, string> = {
  bug: 'Bug',
  risk: 'Risk',
  question: 'Question',
  breaks: 'Breaks callers',
};

/**
 * A card's top line, the reader's note, the agent's finding and the composer alike: its kind, who wrote it and
 * where it stands, then its buttons (NoteActions). One component, so the cards can't drift apart.
 */
export function NoteHeader({
  kind,
  word = KIND_WORD[kind],
  meta,
  children,
}: {
  kind: SignalId;
  /** In place of the kind's name (the composer's "New note") */
  word?: string;
  meta: string;
  children?: ReactNode;
}) {
  return (
    <div className='flex min-h-7 flex-wrap items-center gap-x-2'>
      <span className='inline-flex items-center gap-1 text-xs font-medium text-(--k,var(--foreground))'>
        <SignalIcon signal={kind} size={13} /> {word}
      </span>
      <span data-part='rn-meta' className='min-w-0 text-xs text-muted-foreground'>
        {meta}
      </span>
      {children}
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
        <NoteActions>
          {placed && (
            <IconButton size='sm' label='Edit' data-part='rn-edit' onClick={() => editNote(note)}>
              <Pencil size={14} />
            </IconButton>
          )}
          <IconButton
            size='sm'
            label='Resolve'
            data-part='rn-resolve'
            disabled={busy}
            onClick={() => void resolveNote(note)}
          >
            <Check size={14} />
          </IconButton>
        </NoteActions>
      </NoteHeader>
      <div data-part='rn-text' className={NOTE_TEXT}>
        {note.text}
      </div>
    </div>
  );
}
