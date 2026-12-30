import { useRef, useState, type ReactNode } from 'react';
import type { RepoInfo } from '../../../shared/api.ts';
import { plural } from '../../../../cli-app/text.ts';
import { Field } from '@quiver/ui/Field.tsx';
import { Choice, ChoiceList } from '@quiver/ui/Choice.tsx';
import { growClosed, growOpen, stay } from '@quiver/ui/motion.ts';
import { Select } from '@quiver/ui/Select.tsx';
import { Commits } from './Commits.tsx';
import { baseOptions, runRows, type Range, type Run } from './util.ts';

interface ChangesProps {
  repo: RepoInfo;
  range: Range;
  onRange: (range: Range) => void;
  base: string;
  onBase: (base: string) => void;
  custom: string;
  onCustom: (args: string) => void;
  run: Run | null;
  onRun: (run: Run | null) => void;
}

interface RangeChoiceProps {
  value: Range;
  picked: Range;
  onPick: (range: Range) => void;
  name: ReactNode;
  sub: ReactNode;
  /** On the right: a count, or the field the choice needs */
  meta?: ReactNode;
  disabled?: boolean;
}

/** One way to pick changes: ui/Choice, as one of the ranges. */
function RangeChoice({ value, picked, onPick, name, sub, meta, disabled }: RangeChoiceProps) {
  return (
    <Choice
      type='radio'
      name='range'
      data-range={value}
      checked={picked === value}
      onChange={() => onPick(value)}
      disabled={disabled}
      label={name}
      hint={sub}
      meta={meta}
    />
  );
}

/** `lens diff`, five ways. */
export function Changes({ repo, range, onRange, base, onBase, custom, onCustom, run, onRun }: ChangesProps) {
  const bases = baseOptions(repo);
  const rows = runRows(repo, run);
  // the commits' list grows open under its choice, and shrinks away once another is picked
  const card = useRef<HTMLDivElement | null>(null);
  const picked = useRef(false);
  const [closing, setClosing] = useState(false);
  const pick = (next: Range) => {
    if (next === 'commits' && range !== 'commits') {
      picked.current = !stay(card.current);
      setClosing(false);
    } else if (next !== 'commits') closeCommits();
    onRange(next);
  };
  const closeCommits = () => {
    if (range !== 'commits') return;
    setClosing(true);
    growClosed(card.current, () => setClosing(false));
  };
  const [cardRef] = useState(() => (element: HTMLDivElement | null) => {
    card.current = element;
    // only when it was just picked: not when the picker opens on it
    if (element && picked.current) growOpen(element);
    picked.current = false;
  });
  const shared = { picked: range, onPick: pick };
  return (
    <ChoiceList type='radio' label='Changes'>
      <RangeChoice
        {...shared}
        value='worktree'
        // an empty range can't be opened: the CLI finds nothing in it
        disabled={repo.changed === 0}
        name='Working tree'
        sub={repo.changed > 0 ? "Changes you haven't staged" : 'Nothing unstaged right now'}
        meta={plural(repo.changed, 'file')}
      />
      <RangeChoice
        {...shared}
        value='staged'
        disabled={repo.staged === 0}
        name='Staged'
        sub={repo.staged === 0 ? 'Nothing staged right now' : 'What the next commit would take'}
        meta={plural(repo.staged, 'file')}
      />
      <RangeChoice
        {...shared}
        value='commits'
        disabled={repo.commits.length === 0}
        name='Commits'
        sub={
          repo.commits.length > 0
            ? "One commit, or a run of them, from this branch's history"
            : 'There are no commits yet'
        }
        meta={rows ? plural(rows.oldest - rows.newest + 1, 'commit') : ''}
      />
      {(range === 'commits' || closing) && (
        <Commits
          cardRef={cardRef}
          repo={repo}
          run={run}
          onRun={(next) => {
            onRange('commits');
            onRun(next);
          }}
        />
      )}
      <RangeChoice
        {...shared}
        value='branch'
        disabled={bases.length === 0}
        name={
          <>
            This branch vs
            {bases.length > 0 && (
              <Select
                id='picker-base'
                label='The branch to compare against'
                value={base}
                options={bases}
                onChange={(next) => {
                  closeCommits();
                  onBase(next);
                }}
              />
            )}
          </>
        }
        sub={
          bases.length > 0
            ? `Everything this branch adds, from where it left ${base}`
            : 'There is no other branch to compare against'
        }
        // the count is against the base it was asked for: shown once it is this one's
        meta={bases.length > 0 && repo.base === base && repo.ahead !== null ? plural(repo.ahead, 'commit') : ''}
      />
      <RangeChoice
        {...shared}
        value='custom'
        name='Custom'
        sub={
          <>
            Any <code>git diff</code> arguments
          </>
        }
        meta={
          <Field
            size='sm'
            mono
            id='picker-custom'
            className='w-[220px]'
            aria-label='git diff arguments'
            placeholder='HEAD~3 -- src/'
            value={custom}
            onFocus={() => pick('custom')}
            onChange={(event) => {
              pick('custom');
              onCustom(event.target.value);
            }}
          />
        }
      />
    </ChoiceList>
  );
}
