// The bar under the toolbar: the one place sprig asks, works and answers. One thing at a time, in
// this order: a question (it waits for you: a confirm, a new branch's name, a rename, the drop's
// choice, a pull that can't fast-forward), then the writes on their way, then the last result (with Undo
// while the session offers it). They lie over the panes, so nothing on screen moves as they come and go. A paused
// rebase, merge or cherry-pick stays until it's finished, so its row takes its own room, and the rest shows
// under it. With none of those the bar isn't there: the last fetch and gh's state are in the toolbar.

import {
  ArrowRightLeft,
  CircleAlert,
  CircleCheck,
  GitBranchPlus,
  GitMerge,
  GitPullRequestArrow,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DropKind } from '../../shared/contract.ts';
import { isValidBranchName } from '../../shared/branchName.ts';
import { Banner, BANNER_INSET } from '@quiver/ui/Banner.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { Checkbox } from '@quiver/ui/Choice.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { Spinner } from '@quiver/ui/Spinner.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import {
  askOperation,
  closeAsk,
  dismiss,
  openInEditor,
  operation,
  pullWith,
  runDrop,
  undo,
  write,
} from '../actions.ts';
import { call } from '../bridge.ts';
import { plural, short, worktreeName } from '../format.ts';
import { useFront, useStore, type Ask, type ConfirmAsk } from '../store.ts';
import type { RepoSnapshot } from '../../shared/types.ts';

/** A confirm's list of what goes (the commits, the branches) */
const NAME_LIST =
  'm-0 max-h-[120px] list-none overflow-y-auto rounded-sm border border-border bg-background px-3 py-2 font-mono text-xs [&>li]:truncate [&>li]:leading-[1.7]';
/** What a confirm warns of (the work that would be lost) */
const WARN = 'm-0 text-xs text-risk';
/** The bar in the page's flow: a paused operation's row, or no height at all */
const BAR = 'relative z-50 flex-none';
/** What comes and goes, over the panes: its rows, each with the line under it */
const OVER = 'absolute inset-x-0 top-full flex flex-col bg-card shadow-md';
/**
 * A row of the bar that isn't a Banner (it holds a field, ticks or several answers): Banner's height and sides, so
 * the rows line up
 */
const SAY_ROW = 'flex min-h-9 items-center gap-2 border-b border-border px-4 py-1 text-xs';
/** A row's icon, in its tone */
const ICON = 'inline-flex flex-none text-muted-foreground';

interface StripProps {
  tone: string;
  /** A question that loses nothing: no tint, its title in the text's colour */
  safe: boolean;
  icon: React.ReactNode;
  title: React.ReactNode;
  text: React.ReactNode;
  children: React.ReactNode;
  /** What goes or is lost shows under it, in the same tint: the line under the row is under that instead */
  more: boolean;
  [data: `data-${string}`]: string | undefined;
}

/** A confirm's row: a Banner in the danger's tone (not an alert: it's a question), or a plain row when it's safe */
function Strip({ tone, safe, icon, title, text, children, more, ...data }: StripProps) {
  if (!safe)
    return (
      <Banner
        tone={tone}
        alert={false}
        inset
        className={cn(more && 'border-b-0')}
        icon={icon}
        title={title}
        actions={children}
        {...data}
      >
        {text}
      </Banner>
    );
  return (
    <div className={SAY_ROW} {...data}>
      <span className={ICON}>{icon}</span>
      <span className='min-w-0 flex-1'>
        <b>{title}</b> <span className='text-muted-foreground'>{text}</span>
      </span>
      {children}
    </div>
  );
}

export function Bar() {
  const ask = useStore((state) => state.ask);
  const working = useStore((state) => state.working);
  const note = useStore((state) => state.note);
  const { snapshot } = useFront();
  const op = snapshot?.operation ?? null;
  useAskKeys(ask !== null);
  const over = ask ? <Question key={askKey(ask)} ask={ask} /> : working.length ? <Working /> : note ? <Result /> : null;
  if (!op && !over) return null;
  return (
    // a question takes the focus, so it isn't also read out
    <div className={BAR} data-part='bar' aria-live={ask ? undefined : 'polite'}>
      {op && <Paused />}
      {over && (
        <div className={OVER} data-part='bar-over'>
          {over}
        </div>
      )}
    </div>
  );
}

/** A new question gets fresh fields and focus */
const askKey = (ask: Ask) =>
  ask.kind === 'confirm'
    ? 'confirm:' + ask.title
    : ask.kind === 'drop'
      ? `drop:${ask.preview.a}:${ask.preview.b}`
      : ask.kind === 'new-branch'
        ? 'new:' + ask.from
        : `${ask.kind}:${ask.name}`;

/** Esc cancels the question and ⌘⏎ gives its main answer (the bar-go button, once it's on), unless a menu
 * is open (it closes first). New branch and Rename have no bar-go: their field keeps ⏎ and ⌘⏎. */
function useAskKeys(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const down = (event: KeyboardEvent) => {
      if (document.querySelector('[popover]:popover-open')) return;
      if (event.key === 'Escape') closeAsk();
      else if (event.key === 'Enter' && event.metaKey && !event.shiftKey && !event.altKey) {
        const go = document.querySelector<HTMLButtonElement>('[data-part="bar-go"]:not(:disabled)');
        if (!go) return;
        event.preventDefault();
        go.click();
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [open]);
}

function Question({ ask }: { ask: Ask }) {
  switch (ask.kind) {
    case 'confirm':
      return <Confirm ask={ask} />;
    case 'new-branch':
      return <NewBranch from={ask.from} label={ask.label} />;
    case 'rename':
      return <Rename name={ask.name} />;
    case 'drop':
      return <Drop ask={ask} />;
    case 'diverged':
      return <Diverged name={ask.name} />;
  }
}

/** Cancel comes first and takes the focus: Enter on a confirm never does the destructive thing (⌘⏎ does) */
function Cancel() {
  return (
    <Button size='xs' autoFocus onClick={closeAsk} data-part='bar-cancel'>
      Cancel <Kbd size='sm' combo='Esc' />
    </Button>
  );
}

function Confirm({ ask }: { ask: ConfirmAsk }) {
  const [tick, setTick] = useState(false);
  const [option, setOption] = useState(false);
  const { list, warning } = option && ask.withOption ? ask.withOption : ask;
  // with a withOption, the tick follows whichever list is shown: required only when that one loses something
  const needsTick = !!ask.tick && (!ask.withOption || list.length > 0);
  const go = () => {
    closeAsk();
    void ask.run(option);
  };
  return (
    <>
      <Strip
        tone={ask.safe ? 'var(--muted-foreground)' : 'var(--destructive)'}
        safe={!!ask.safe}
        data-part='bar-confirm'
        icon={ask.safe ? <ArrowRightLeft size={15} /> : <Trash2 size={15} />}
        title={ask.title}
        text={ask.body}
        more={!!warning || list.length > 0}
      >
        {needsTick && (
          <Checkbox checked={tick} onChange={setTick}>
            {ask.tick}
          </Checkbox>
        )}
        {ask.option && (
          // a disabled tick says why in its tooltip: the span holds it, as the drop's disabled answers do
          <span className='inline-flex' {...tipAttrs(ask.optionOff ?? undefined, { side: 'end' })}>
            <Checkbox checked={option} onChange={setOption} disabled={!!ask.optionOff}>
              {ask.option}
            </Checkbox>
          </span>
        )}
        <Cancel />
        <Button
          size='xs'
          variant={ask.safe ? 'primary' : 'danger'}
          disabled={needsTick && !tick}
          onClick={go}
          data-part='bar-go'
        >
          {ask.go} <Kbd size='sm' combo='⌘⏎' />
        </Button>
      </Strip>
      {(warning || list.length > 0) && (
        // under the row's text: past its padding, its 15px icon and the gap after it
        <div
          data-part='bar-more'
          className={cn(
            BANNER_INSET,
            'flex flex-col gap-2 border-b border-tone-line pr-4 pb-2 pl-[calc(calc(var(--spacing)*4)+15px+calc(var(--spacing)*2))] [--tone:var(--destructive)]',
          )}
        >
          {warning && (
            <p data-part='bar-warning' className={WARN}>
              {warning}
            </p>
          )}
          {list.length > 0 && (
            <ul className={NAME_LIST}>
              {list.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

/** A branch name being typed: `taken` by another branch, `valid` when git allows it, it's free and it isn't `old` */
function useBranchName(old: string | null) {
  const { snapshot } = useFront();
  const [name, setName] = useState(old ?? '');
  const trimmed = name.trim();
  const taken = trimmed !== old && !!snapshot?.branches.some((branch) => branch.name === trimmed);
  const valid = isValidBranchName(trimmed) && !taken && trimmed !== old;
  return { name, setName, trimmed, taken, valid };
}

function NewBranch({ from, label }: { from: string; label: string }) {
  const { active } = useFront();
  const { name, setName, trimmed, taken, valid } = useBranchName(null);
  const [checkout, setCheckout] = useState(true);
  const create = () => {
    if (!valid || active === null) return;
    closeAsk();
    void write(active, `Creating ${trimmed}…`, () => call('repo:create', active, trimmed, from, checkout));
  };
  return (
    <div className={SAY_ROW} data-part='new-branch'>
      <span className={ICON}>
        <GitBranchPlus size={15} />
      </span>
      <span className='min-w-0'>
        New branch from <b>{label}</b>
      </span>
      {/* one field: the name, and at its right end whether to switch to it (⌘⏎ flips it) */}
      <Field
        size='sm'
        autoFocus
        className='w-[300px] flex-none'
        invalid={!!name && !valid}
        placeholder='feat/something'
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          if (event.metaKey) setCheckout((now) => !now);
          else create();
        }}
        end={
          <Checkbox checked={checkout} onChange={setCheckout} shortcut='⌘⏎' className='text-xs'>
            switch to it
          </Checkbox>
        }
      />
      <span className='min-w-0 flex-1 text-xs text-risk'>
        {name && taken ? 'Name taken' : name && !valid ? 'Not a valid name' : ''}
      </span>
      <Button size='xs' onClick={closeAsk}>
        Cancel
      </Button>
      <Button size='xs' variant='primary' disabled={!valid} onClick={create}>
        {checkout ? 'Create and switch' : 'Create'}
      </Button>
    </div>
  );
}

function Rename({ name: old }: { name: string }) {
  const { active, snapshot } = useFront();
  const { name, setName, trimmed, taken, valid } = useBranchName(old);
  const branch = snapshot?.branches.find((entry) => entry.name === old);
  const rename = () => {
    if (!valid || active === null) return;
    closeAsk();
    void write(active, `Renaming ${old} to ${trimmed}…`, () => call('repo:rename', active, old, trimmed));
  };
  return (
    <div className={SAY_ROW} data-part='rename'>
      <span className={ICON}>
        <Pencil size={15} />
      </span>
      <span className='min-w-0'>
        Rename <b>{old}</b>
      </span>
      <Field
        size='sm'
        autoFocus
        className='w-[300px] flex-none'
        invalid={!!name && !valid && name !== old}
        value={name}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && rename()}
      />
      <span className='min-w-0 flex-1 text-muted-foreground'>
        {taken ? (
          <span className='text-xs text-risk'>Name taken</span>
        ) : branch?.upstream ? (
          `${branch.upstream} keeps its name`
        ) : (
          ''
        )}
      </span>
      <Button size='xs' onClick={closeAsk}>
        Cancel
      </Button>
      <Button size='xs' variant='primary' disabled={!valid} onClick={rename}>
        Rename
      </Button>
    </div>
  );
}

const DROP_WORDS: Record<DropKind, { button: string; detail: string }> = {
  rebase: { button: 'Rebase', detail: 'Replays its commits on top; stacked branches follow.' },
  merge: { button: 'Merge', detail: 'Always a merge commit.' },
  ff: { button: 'Fast-forward', detail: 'Moves the target up; no new commit.' },
};

function Drop({ ask }: { ask: Extract<Ask, { kind: 'drop' }> }) {
  const { preview } = ask;
  const { snapshot } = useFront();
  const first = preview.options.find((option) => option.possible)?.kind;
  return (
    <div className={SAY_ROW} data-part='drop'>
      <span className={ICON}>
        <GitMerge size={15} />
      </span>
      <span className='min-w-0 flex-1'>
        <b>{preview.a}</b> on <b>{preview.b}</b>{' '}
        <span className='text-muted-foreground'>
          · {plural(preview.aheadA, 'commit')} ahead, {preview.behindA} behind
        </span>
      </span>
      <Cancel />
      {preview.options.map((option) => {
        const words = DROP_WORDS[option.kind];
        const tip = option.possible
          ? `${words.detail}${option.where ? ` Runs in ${snapshot ? worktreeName(snapshot.root, option.where) : option.where}.` : ''}`
          : option.why;
        return (
          // a disabled button gets no pointer events: its wrapper carries the reason
          <span key={option.kind} className='inline-flex' {...tipAttrs(tip ?? undefined, { side: 'end' })}>
            <Button
              size='xs'
              variant={option.kind === first ? 'primary' : 'default'}
              disabled={!option.possible}
              onClick={() => void runDrop(preview.a, preview.b, option.kind)}
              data-part={option.kind === first ? 'bar-go' : undefined}
            >
              {words.button}
              {option.kind === first && <Kbd size='sm' combo='⌘⏎' />}
            </Button>
          </span>
        );
      })}
    </div>
  );
}

function Diverged({ name }: { name: string }) {
  const { snapshot } = useFront();
  const branch = snapshot?.branches.find((entry) => entry.name === name);
  const upstream = branch?.upstream ?? 'origin';
  return (
    <div className={SAY_ROW} data-part='diverged'>
      <span className={ICON}>
        <GitPullRequestArrow size={15} />
      </span>
      <span className='min-w-0 flex-1'>
        <b>{name}</b> and <b>{upstream}</b> have both moved{' '}
        {branch && (
          <span className='text-muted-foreground'>
            · {branch.ahead} ahead, {branch.behind} behind
          </span>
        )}
      </span>
      <Cancel />
      <span className='inline-flex' {...tipAttrs('Keeps both lines, with a merge commit', { side: 'end' })}>
        <Button size='xs' onClick={() => void pullWith(name, 'merge')}>
          Merge
        </Button>
      </span>
      <span
        className='inline-flex'
        {...tipAttrs(`Puts your commits on top of origin's (${short(branch?.sha ?? '')} moves)`, { side: 'end' })}
      >
        <Button size='xs' variant='primary' onClick={() => void pullWith(name, 'rebase')} data-part='bar-go'>
          Rebase on {upstream} <Kbd size='sm' combo='⌘⏎' />
        </Button>
      </span>
    </div>
  );
}

function Paused() {
  const { snapshot } = useFront();
  const op = snapshot?.operation;
  if (!op) return null;
  const word = op.kind === 'cherry-pick' ? 'Cherry-pick' : op.kind[0]!.toUpperCase() + op.kind.slice(1);
  const conflicts = op.conflicts.length;
  return (
    <Banner
      tone='var(--risk)'
      data-kind='paused'
      inset
      icon={<CircleAlert size={15} />}
      title={`${word} paused`}
      actions={<PausedActions op={op} conflicts={conflicts} />}
    >
      {[op.label, op.step !== null && op.total !== null && `step ${op.step} of ${op.total}`]
        .filter(Boolean)
        .join(' · ')}
      {op.label || op.step !== null ? ' · ' : ''}
      {conflicts > 0 ? (
        <span className='text-foreground'>{plural(conflicts, 'file has', 'files have')} conflicts</span>
      ) : (
        'conflicts resolved: continue'
      )}
    </Banner>
  );
}

function PausedActions({ op, conflicts }: { op: NonNullable<RepoSnapshot['operation']>; conflicts: number }) {
  return (
    <>
      <Button size='xs' onClick={() => void openInEditor(null, op.conflicts[0] ?? null)}>
        Open in editor
      </Button>
      <span className='inline-flex' {...tipAttrs(conflicts ? 'Resolve and stage the conflicts first' : undefined)}>
        <Button size='xs' variant='primary' disabled={conflicts > 0} onClick={() => void operation('continue')}>
          Continue
        </Button>
      </span>
      {op.kind === 'rebase' && (
        <Button size='xs' onClick={() => askOperation('skip', op.kind)}>
          Skip
        </Button>
      )}
      <Button size='xs' variant='danger' onClick={() => askOperation('abort', op.kind)}>
        Abort
      </Button>
    </>
  );
}

function Working() {
  const working = useStore((state) => state.working);
  const first = working[0];
  if (!first) return null;
  return (
    <div className={SAY_ROW} data-part='working'>
      <span className={cn(ICON, 'text-primary')}>
        <Spinner size={14} />
      </span>
      <span className='min-w-0 flex-1 truncate'>{first.label}</span>
      {working.length > 1 && (
        <span className='text-xs text-muted-foreground'>then {plural(working.length - 1, 'more')}</span>
      )}
    </div>
  );
}

function Result() {
  const note = useStore((state) => state.note);
  if (!note) return null;
  const actions = (
    <>
      {note.undo && (
        <Button size='xs' variant='ghost' onClick={() => void undo(note.undo!.tab, note.undo!.id)} data-part='bar-undo'>
          Undo <Kbd size='sm' combo='⌘Z' />
        </Button>
      )}
      <IconButton label='Dismiss' tip={false} size='xs' onClick={() => dismiss(note.id)}>
        <X size={13} />
      </IconButton>
    </>
  );
  if (note.error)
    // the bar is already a live region: it says the error, so it isn't an alert of its own
    return (
      <Banner
        tone='var(--del)'
        alert={false}
        wrap
        data-part='bar-error'
        inset
        icon={<CircleAlert size={15} />}
        actions={actions}
      >
        {note.message}
      </Banner>
    );
  return (
    <div className={SAY_ROW} data-part='bar-result'>
      <span className={cn(ICON, 'text-add')}>
        <CircleCheck size={15} />
      </span>
      <span className='min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]'>{note.message}</span>
      {actions}
    </div>
  );
}
