import { LINE_NOTE, NOTE_TEXT, NoteHeader } from './index.tsx';
import { useState } from 'react';
import clsx from 'clsx';
import type { NoteKind } from '../../../cli-app/notes/store.ts';
import { type NoteDraft, useLens } from '../../store.ts';
import { isBusy } from '../../model/status.ts';
import { NOTE_KINDS } from '../../model/notes.ts';
import { cancelNote, saveNote } from '../../actions/notes.ts';
import { baseName } from '../../shared.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { Chip } from '@quiver/ui/Chip.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { TextArea } from '@quiver/ui/TextArea.tsx';

/** "app.ts:50–51", or "app.ts: removed 16": the lines the note is on. */
function draftPlace(draft: NoteDraft): string {
  const span = draft.start === draft.end ? String(draft.start) : draft.start + '–' + draft.end;
  return baseName(draft.file) + (draft.side === 'old' ? ': removed ' : ':') + span;
}

/** A note being written (or edited) under its lines: its kind, its text. Keyed by the draft, so another starts empty. */
export function NoteComposer({ draft }: { draft: NoteDraft }) {
  const [kind, setKind] = useState<NoteKind>(draft.editing?.kind ?? 'question');
  const [text, setText] = useState(draft.editing?.text ?? '');
  const busy = useLens((state) => isBusy(state, 'note'));
  const blocked = busy || !text.trim();
  const save = () => {
    if (!blocked) void saveNote(kind, text);
  };
  return (
    <div data-part='line-note' className={clsx(LINE_NOTE, 'k-' + kind)} id='note-composer'>
      <NoteHeader kind={kind} word={draft.editing ? 'Edit note' : 'New note'} meta={draftPlace(draft)} />
      {/* bare: the card is its box, and takes the focus ring */}
      <TextArea
        bare
        grow
        className={clsx(NOTE_TEXT, 'w-full')}
        id='note-input'
        rows={2}
        value={text}
        placeholder='What your agent should know…'
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            save();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            cancelNote();
          }
        }}
      />
      <div className='mt-1 flex flex-wrap items-center gap-2'>
        <span className='inline-flex flex-wrap items-center gap-1' role='group' aria-label='Kind'>
          {NOTE_KINDS.map((option) => (
            <Chip
              key={option.kind}
              id={'note-kind-' + option.kind}
              color={option.color}
              checked={kind === option.kind}
              onChange={() => setKind(option.kind)}
            >
              {option.label}
            </Chip>
          ))}
        </span>
        {/* their keys inside them; ⇧↵ for a new line is the usual, and works unlisted */}
        <span className='ml-auto inline-flex items-center gap-1'>
          <Button variant='ghost' size='sm' onClick={cancelNote}>
            Cancel <Kbd size='sm' combo='Esc' />
          </Button>
          <Button variant='primary' size='sm' id='note-save' disabled={blocked} onClick={save}>
            Save <Kbd size='sm' combo='↵' />
          </Button>
        </span>
      </div>
    </div>
  );
}
