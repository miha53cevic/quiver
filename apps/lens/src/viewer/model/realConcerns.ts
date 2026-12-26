// What goes along to the agent: the reader's notes and the review's findings they haven't resolved
// (concerns and callers it may break), alike, as text for the agent that will fix them.

import type { ReaderNote } from '../../cli-app/notes/store.ts';
import type { LensState } from '../store.ts';
import type { ViewerPayload } from '../../cli-app/render/web/server.ts';
import { memo, plural } from '../shared.ts';
import { type Finding, findingMark, findings, type Marks, staleFindings, type Unit } from './signals.ts';
import { placeOn } from './notes.ts';

export interface RealConcerns {
  /** The open findings, in the review's order; stale: written for code that changed since, as a changed note */
  items: { unit: Unit; finding: Finding; stale: boolean }[];
  /** How many of them are concerns, and how many callers it may break */
  concernCount: number;
  breakCount: number;
  /** How many units they are in */
  unitCount: number;
  /** The reader's notes, each a bug, risk or question */
  notes: ReaderNote[];
  /** What the copy button copies */
  text: string;
}

/** How many go along, notes and findings alike */
export const handoffCount = (real: RealConcerns): number => real.notes.length + real.items.length;

/** "3 notes": the reader's and the review's, counted as one */
export const handoffLabel = (real: RealConcerns): string => plural(handoffCount(real), 'note');

/** One finding as the agent can act on it: where it is ("N31" a line of the file, "O16" one the diff removed) and what it says. */
function findingText({ unit, finding, stale }: RealConcerns['items'][number], index: number): string {
  const changed = stale ? '\n   (The code there changed since the review was written.)' : '';
  if (finding.kind === 'breaks') {
    const callers = finding.possibleBreak.callers.map((caller) => caller.file + ':' + caller.line).join(', ');
    return (
      `\n${index + 1}. [breaks callers · review] ${unit.displayFile} — ${unit.name}\n   ${finding.text}` +
      (callers ? '\n   Callers: ' + callers : '') +
      changed
    );
  }
  const { line } = finding.concern;
  const place = line.startsWith('O')
    ? `${unit.displayFile} (removed line ${line.slice(1)})`
    : `${unit.displayFile}:${line.slice(1)}`;
  return `\n${index + 1}. [${finding.kind} · review] ${place} — ${unit.name}\n   ${finding.text}${changed}`;
}

const lineSpan = (start: number, end: number) => (start === end ? String(start) : start + '–' + end);

/** One of the reader's notes as the agent can act on it: where its lines are now, and what it says. */
function noteText(files: ViewerPayload['files'], note: ReaderNote, index: number): string {
  const file = files.find((candidate) => candidate.file === note.file);
  const placed = file ? placeOn(file, note) : null;
  const start = placed?.start ?? note.start;
  const end = placed?.end ?? note.end;
  const place =
    note.side === 'old'
      ? `${note.file} (removed ${start === end ? 'line' : 'lines'} ${lineSpan(start, end)})`
      : `${note.file}:${lineSpan(start, end)}`;
  const changed = placed && !placed.changed ? '' : '\n   (The code there changed since this was written.)';
  return `\n${index + 1}. [${note.kind} · reviewer] ${place}\n   ${note.text.split('\n').join('\n   ')}${changed}`;
}

/** What the text asks first: who raised what, and what to do with each kind. */
function intro(fromReview: number, notes: number): string {
  const what = 'Fix the bugs and risks; answer the questions without changing code.';
  if (notes === 0) return 'Act on these notes a lens review raised and the reviewer kept. ' + what;
  if (fromReview === 0) return 'Act on these notes the reviewer wrote in a lens review. ' + what;
  return (
    'Act on these lens review notes: some the reviewer wrote, some the review raised and the reviewer kept. ' + what
  );
}

export const realConcerns = memo(
  (
    units: readonly Unit[],
    marks: Marks,
    allNotes: readonly ReaderNote[],
    files: ViewerPayload['files'],
  ): RealConcerns => {
    const items: RealConcerns['items'] = [];
    const open = (finding: Finding) => findingMark(marks, finding) !== 'dismissed';
    for (const unit of units) {
      for (const finding of findings(unit).filter(open)) items.push({ unit, finding, stale: false });
      for (const finding of staleFindings(unit).filter(open)) items.push({ unit, finding, stale: true });
    }
    const notes = allNotes.toSorted((one, other) => one.file.localeCompare(other.file) || one.start - other.start);
    const lines = [
      intro(items.length, notes.length),
      ...notes.map((note, index) => noteText(files, note, index)),
      ...items.map((item, index) => findingText(item, notes.length + index)),
    ];
    const breakCount = items.filter(({ finding }) => finding.kind === 'breaks').length;
    return {
      items,
      concernCount: items.length - breakCount,
      breakCount,
      unitCount: new Set(items.map((item) => item.unit.id)).size,
      notes,
      text: lines.join('\n') + '\n',
    };
  },
);

/** With no review, the reader's notes alone. */
const NO_UNITS: readonly Unit[] = [];
const NO_MARKS: Marks = new Map();
export function notesForAgent(notes: readonly ReaderNote[], files: ViewerPayload['files']): RealConcerns {
  return realConcerns(NO_UNITS, NO_MARKS, notes, files);
}

/** What a copy for the agent hands over: with a review, its open findings too; memoized, so a selector may return it. */
export function handoff(state: LensState): RealConcerns {
  return state.data.review
    ? realConcerns(state.data.review.units, state.concernMarks, state.notes, state.data.files)
    : notesForAgent(state.notes, state.data.files);
}
