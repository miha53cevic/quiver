// One of the agent's findings under its line in the code, as a reader's note sits there: what it
// suspects, and the reader's call. A break lists its callers, each a peek at the call.

import { type ReactNode, useState } from 'react';
import clsx from 'clsx';
import { RefreshCw } from 'lucide-react';
import type { ConcernMark } from '../store.ts';
import type { PlacedFinding } from '../model/review.ts';
import { type BreakFinding, concernLabel, findingMark, isBreak, isConcern, SIGNALS } from '../model/signals.ts';
import { hiddenStyle } from '../shared.ts';
import { LINE_NOTE } from './Notes/index.tsx';
import { SignalIcon } from './SignalIcon.tsx';
import { Verdict } from './Verdict.tsx';
import { AgentText } from './AgentText.tsx';
import { Card } from '@quiver/ui/Card.tsx';
import { Disclosure } from '@quiver/ui/Disclosure.tsx';

interface FindingCardProps {
  placed: PlacedFinding;
  mark: ConcernMark | null;
  /** Opened from the panel: ringed, so the eye finds it */
  focused: boolean;
}

export function FindingCard({ placed, mark, focused }: FindingCardProps) {
  const { finding, stale } = placed;
  const label = isConcern(finding)
    ? concernLabel(finding.concern, mark)
    : mark === 'real'
      ? 'confirmed break'
      : SIGNALS.breaks.one;
  return (
    <div
      data-part='line-note'
      data-note='finding'
      data-finding={finding.key}
      data-kind={finding.kind}
      data-mark={mark ?? undefined}
      data-real={mark === 'real' || undefined}
      data-changed={stale || undefined}
      data-focused={focused || undefined}
      className={clsx(LINE_NOTE, 'k-' + finding.kind, 'data-focused:ring-2 data-focused:ring-(--k)')}
    >
      <div className='mb-1 flex flex-wrap items-center gap-x-2 gap-y-1'>
        <b className='inline-flex items-center gap-1 text-(--k,var(--input)) eyebrow'>
          <SignalIcon signal={finding.kind} confirmed={mark === 'real'} /> {label}
        </b>
        {stale && (
          <span data-part='finding-stale' className='inline-flex items-center gap-1 text-xs text-mod'>
            <RefreshCw size={11} /> code changed since
          </span>
        )}
        <span className='ml-auto inline-flex flex-wrap items-center gap-1'>
          <Verdict finding={finding} mark={mark} size='xs' />
        </span>
      </div>
      <div data-part='rn-text' className='[overflow-wrap:anywhere] whitespace-pre-wrap'>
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
 * each card under its line, that line flagged in its kind's color. A dismissed one is gone from the code,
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
    const card = <FindingCard key={finding.key} placed={placed} mark={mark} focused={finding.key === focused} />;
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
