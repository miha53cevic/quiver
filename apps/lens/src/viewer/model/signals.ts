// A unit's signals: the agent's open concerns, the callers it may break, the reader's marks.

import type { Concern } from '../../cli-app/summary/store.ts';
import type { SummaryView, ViewUnit } from '../../cli-app/summary/view.ts';
import type { ConcernMark, LensState, SignalId } from '../store.ts';
import { baseName } from '../shared.ts';

export type Unit = ViewUnit;

/** Only for a reason on record: an open concern (by kind) or callers it may break. */
export const SIGNALS: Record<SignalId, { one: string; many: string }> = {
  bug: { one: 'possible bug', many: 'possible bugs' },
  risk: { one: 'possible risk', many: 'risks' },
  question: { one: 'question', many: 'questions' },
  breaks: { one: 'may break callers', many: 'may break callers' },
};

export type Marks = LensState['concernMarks'];
export type PossibleBreak = NonNullable<Unit['summary']>['breaks'][number];

/** Something the agent suspects, which the reader rules on: a concern on a line, or callers it may break. */
export type Finding = { key: string; text: string } & (
  { kind: Concern['kind']; concern: Concern } | { kind: 'breaks'; possibleBreak: PossibleBreak }
);
export type ConcernFinding = Extract<Finding, { concern: Concern }>;
export type BreakFinding = Extract<Finding, { possibleBreak: PossibleBreak }>;

export const isConcern = (finding: Finding): finding is ConcernFinding => finding.kind !== 'breaks';
export const isBreak = (finding: Finding): finding is BreakFinding => finding.kind === 'breaks';

const findingsByUnit = new WeakMap<Unit, Finding[]>();

/** A label counted from the unit's anchor: the same for a unit that only moved, as its hash is. */
function anchoredLabel(unit: Unit, label: string): string {
  const line = Number(label.slice(1));
  return label.startsWith('O') ? 'O' + (line - unit.anchor.o) : 'N' + (line - unit.anchor.n);
}

/**
 * The unit's findings: its concerns, then the callers it may break. Each is keyed by the unit's
 * hash and what it says, so a re-summarized unit starts fresh, and a reordered list or a unit that
 * only moved keeps its marks.
 */
export function findings(unit: Unit): Finding[] {
  let list = findingsByUnit.get(unit);
  if (!list) {
    const prefix = unitViewKey(unit) + '#';
    list = [
      ...(unit.summary?.concerns ?? []).map((concern) => concernFinding(prefix, unit, concern)),
      ...(unit.summary?.breaks ?? []).map((possibleBreak): Finding => ({
        key: prefix + 'breaks::' + possibleBreak.summary,
        text: possibleBreak.summary,
        kind: 'breaks',
        possibleBreak,
      })),
    ];
    findingsByUnit.set(unit, list);
  }
  return list;
}

function concernFinding(prefix: string, unit: Unit, concern: Concern): Finding {
  return {
    key: prefix + concern.kind + ':' + anchoredLabel(unit, concern.line) + ':' + concern.text,
    text: concern.text,
    kind: concern.kind,
    concern,
  };
}

const staleByUnit = new WeakMap<Unit, Finding[]>();

/**
 * A stale unit's concerns (written for code that changed since), keyed by the hash they were written
 * for: the reader's marks on them still apply. Its breaks aren't kept: their callers were checked
 * against the old code.
 */
export function staleFindings(unit: Unit): Finding[] {
  let list = staleByUnit.get(unit);
  if (!list) {
    const prefix = unit.id + '@' + unit.staleHash + '#';
    list = unit.staleHash ? unit.staleConcerns.map((concern) => concernFinding(prefix, unit, concern)) : [];
    staleByUnit.set(unit, list);
  }
  return list;
}

export function findingMark(marks: Marks, finding: Finding): ConcernMark | null {
  return marks.get(finding.key) || null;
}

/** "possible bug", or "confirmed bug" once the reader marked it real */
export function concernLabel(concern: Concern, mark: ConcernMark | null): string {
  return mark === 'real' ? 'confirmed ' + concern.kind : SIGNALS[concern.kind].one;
}

export function unitLabel(unit: Unit): string {
  if (unit.name === '(module)') return 'imports & module-level';
  if (unit.name === '(file)') return baseName(unit.displayFile);
  return unit.name;
}

export function unitViewKey(unit: Unit): string {
  return unit.id + '@' + unit.hash;
}

export function unitById(summary: SummaryView | null, unitId: string | null | undefined): Unit | null {
  return (summary?.units || []).find((unit) => unit.id === unitId) || null;
}
