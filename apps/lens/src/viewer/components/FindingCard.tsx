// One of the agent's findings under its line in the code: the same card as a reader's note
// (NoteHeader), and like one it goes along to the agent until dismissed. A break lists its callers,
// each a peek at the call.

import { type ReactNode, useState } from 'react';
import clsx from 'clsx';
import { RotateCcw, X } from 'lucide-react';
import type { ConcernMark } from '../store.ts';
import type { PlacedFinding } from '../model/review.ts';
import { type BreakFinding, findingMark, isBreak } from '../model/signals.ts';
import { setMark } from '../actions/agentReview.ts';
import { hiddenStyle } from '../shared.ts';
import { LINE_NOTE, NOTE_TEXT, NoteActions, NoteHeader } from './Notes/index.tsx';
import { AgentText } from './AgentText.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Card } from '@quiver/ui/Card.tsx';
import { Disclosure } from '@quiver/ui/Disclosure.tsx';

interface FindingCardProps {
  placed: PlacedFinding;
  mark: ConcernMark | null;
}

/** What the top line says after the kind: who raised it, and where it stands when that's unusual */
function findingState(stale: boolean, dismissed: boolean): string {
  if (dismissed) return 'Review · dismissed';
  if (stale) return 'Review · line changed since';
  return 'Review';
}

// Opened from the panel, a finding lands as a note does (its line marked and flashed, landOn): no ring of its own,
// which read as another kind of card and stayed until another finding was opened. Dismiss, not the note's Resolve:
// an open finding goes along to the agent, and the reader's one choice is to leave it out.
export function FindingCard({ placed, mark }: FindingCardProps) {
  const { finding, stale } = placed;
  const dismissed = mark === 'dismissed';
  return (
    <div
      data-part='line-note'
      data-note='finding'
      data-finding={finding.key}
      data-kind={finding.kind}
      data-resolved={dismissed || undefined}
      data-changed={stale || undefined}
      className={clsx(LINE_NOTE, 'k-' + finding.kind, 'data-resolved:opacity-60 data-resolved:hover:opacity-100')}
    >
      <NoteHeader kind={finding.kind} meta={findingState(stale, dismissed)}>
        {/* the same mark again takes it back (setMark) */}
        <NoteActions always={dismissed}>
          {dismissed ? (
            <IconButton
              size='sm'
              label='Restore'
              data-part='rn-restore'
              onClick={() => setMark(finding.key, 'dismissed')}
            >
              <RotateCcw size={14} />
            </IconButton>
          ) : (
            <IconButton
              size='sm'
              label='Dismiss: not sent to your agent'
              data-part='rn-dismiss'
              onClick={() => setMark(finding.key, 'dismissed')}
            >
              <X size={14} />
            </IconButton>
          )}
        </NoteActions>
      </NoteHeader>
      <div data-part='rn-text' className={clsx(NOTE_TEXT, dismissed && 'line-through decoration-muted-foreground/50')}>
        <AgentText text={finding.text} />
      </div>
      {isBreak(finding) && <Callers callers={finding.possibleBreak.callers} />}
    </div>
  );
}

/** A break's callers: each opens a peek at the call, the lines around it. */
function Callers({ callers }: { callers: BreakFinding['possibleBreak']['callers'] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div data-part='callers' className='mt-1 flex flex-col gap-1'>
      {callers.map((caller, callerIndex) => (
        <div key={caller.file + ':' + caller.line}>
          <Disclosure
            open={open === callerIndex}
            className='-ml-2 font-mono text-xs text-muted-foreground'
            data-peek={callerIndex}
            onClick={() => setOpen(open === callerIndex ? null : callerIndex)}
          >
            {caller.file + ':' + caller.line}
          </Disclosure>
          <Card
            flush
            className='mt-1 overflow-x-auto py-1 font-mono text-xs/[1.6] text-code-fg'
            data-part='peek'
            style={hiddenStyle(open !== callerIndex)}
          >
            {caller.lines.map((peekLine) => (
              <div key={peekLine.n} className={clsx('row', peekLine.n === caller.line && 'call')}>
                <span className='num'>{peekLine.n}</span>
                <span className='mark' />
                <span>{peekLine.text || ' '}</span>
              </div>
            ))}
          </Card>
        </div>
      ))}
    </div>
  );
}

/**
 * Adds the agent's findings on a file to the code's row marks, as addNoteMarks does the reader's notes:
 * each card under its line, that line flagged in its kind's color. A resolved one is gone from the code,
 * but for the one the panel just opened, which shows its card (with Restore) unflagged.
 */
export function addFindingMarks(
  marks: { classes: Map<string, string>; notes: Map<string, ReactNode[]> },
  placedList: readonly PlacedFinding[],
  concernMarks: ReadonlyMap<string, ConcernMark>,
  focused: string | null,
): void {
  for (const placed of placedList) {
    const { finding, label } = placed;
    const mark = findingMark(concernMarks, finding);
    if (mark === 'dismissed' && finding.key !== focused) continue;
    const card = <FindingCard key={finding.key} placed={placed} mark={mark} />;
    marks.notes.set(label, [...(marks.notes.get(label) ?? []), card]);
    if (mark !== 'dismissed') marks.classes.set(label, clsx(marks.classes.get(label), 'flagged', 'k-' + finding.kind));
  }
}

/** The open findings' kinds by row, over the notes' (the overview ruler's ticks) */
export function withFindings(
  flagged: ReadonlyMap<string, string>,
  placedList: readonly PlacedFinding[],
  concernMarks: ReadonlyMap<string, ConcernMark>,
): ReadonlyMap<string, string> {
  const open = placedList.filter((placed) => findingMark(concernMarks, placed.finding) !== 'dismissed');
  if (open.length === 0) return flagged;
  return new Map([...flagged, ...open.map((placed): [string, string] => [placed.label, placed.finding.kind])]);
}
