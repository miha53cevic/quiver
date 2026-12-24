// ⋯ → Clear saved data…: what the app keeps (clear.ts's kinds, read fresh as it opens), one row per kind.
// Nothing goes until a kind is ticked and Clear is pressed; what would go is listed under the rows. A kind with
// two scopes picks one in a Segmented on its row, both counts in sight. Each opening starts with nothing ticked.

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from './Button.tsx';
import { Choice, ChoiceList } from './Choice.tsx';
import { countText, type ClearKindInfo, type ClearScope } from './clear.ts';
import { Modal } from './Modal.tsx';
import { Segmented } from './Segmented.tsx';

interface ClearDataDialogProps {
  open: boolean;
  onClose: () => void;
  /** Changes on every opening (when the kinds were read): the ticks start over */
  opened: number;
  kinds: ClearKindInfo[];
  /** What each scope is called here ("This review", "All reviews") */
  scopeLabels: Record<ClearScope, string>;
  /** The footer's muted line: what stays */
  note: string;
  /** A clear is on its way: Clear waits */
  busy?: boolean;
  /** The ticked kinds that hold something, each in its scope */
  onClear: (picks: Record<string, ClearScope>) => void;
  /** The dialog's id, for the page's own use */
  id?: string;
}

/**
 * Picking a scope leaves the tick as it was: a click there isn't the row's. A browser skips a label's activation
 * for a button inside it, but not every DOM does (happy-dom); natively, since React's own handler runs at the
 * root, after the label has acted.
 */
function notTheRows(element: HTMLElement | null) {
  if (!element) return;
  const keep = (event: Event) => event.preventDefault();
  element.addEventListener('click', keep);
  return () => element.removeEventListener('click', keep);
}

/** The first scope with something in it, else the first one */
function firstScope(plans: ClearKindInfo['plans']): ClearScope {
  const scopes = Object.keys(plans) as ClearScope[];
  return scopes.find((scope) => (plans[scope]?.count ?? 0) > 0) ?? scopes[0] ?? 'all';
}

export function ClearDataDialog({
  open,
  onClose,
  opened,
  kinds,
  scopeLabels,
  note,
  busy = false,
  onClear,
  id,
}: ClearDataDialogProps) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [scopes, setScopes] = useState<Record<string, ClearScope>>({});
  // a fresh pick on every opening: nothing stays ticked from the last one (state reset while rendering, as React
  // allows for state that follows a prop)
  const [shownFor, setShownFor] = useState(opened);
  if (shownFor !== opened) {
    setShownFor(opened);
    setChecked(new Set());
    setScopes({});
  }
  const scopeOf = (kind: ClearKindInfo): ClearScope => scopes[kind.id] ?? firstScope(kind.plans);
  const toggle = (kindId: string, on: boolean) => {
    const next = new Set(checked);
    if (on) next.add(kindId);
    else next.delete(kindId);
    setChecked(next);
  };
  const picked = kinds.filter((kind) => checked.has(kind.id) && (kind.plans[scopeOf(kind)]?.count ?? 0) > 0);
  const gone = picked.flatMap((kind) => kind.plans[scopeOf(kind)]?.paths ?? []);

  return (
    <Modal
      open={open}
      onClose={onClose}
      id={id}
      part='clear'
      title='Clear saved data'
      closeButton
      footer={
        <>
          <span className='min-w-0 flex-1 text-xs text-muted-foreground'>{note}</span>
          <Button data-part='clear-cancel' variant='ghost' onClick={onClose}>
            Cancel
          </Button>
          <Button
            id='clear-confirm'
            data-part='clear-confirm'
            variant='danger'
            disabled={gone.length === 0 || busy}
            onClick={() => onClear(Object.fromEntries(picked.map((kind) => [kind.id, scopeOf(kind)])))}
          >
            <Trash2 size={14} />
            Clear
          </Button>
        </>
      }
    >
      <ChoiceList type='checkbox' label='What to clear'>
        {kinds.map((kind) => {
          const scope = scopeOf(kind);
          const offered = Object.keys(kind.plans) as ClearScope[];
          const empty = offered.every((option) => (kind.plans[option]?.count ?? 0) === 0);
          return (
            <div key={kind.id} className='flex flex-col'>
              <Choice
                type='checkbox'
                id={'clear-' + kind.id}
                data-kind={kind.id}
                checked={checked.has(kind.id)}
                disabled={empty}
                onChange={(on) => toggle(kind.id, on)}
                label={kind.label}
                hint={empty ? 'nothing saved' : countText(kind.unit, kind.plans[scope]?.count ?? 0)}
                meta={
                  offered.length > 1 && !empty ? (
                    <span className='inline-flex' ref={notTheRows}>
                      <Segmented
                        id={'clear-scope-' + kind.id}
                        label={kind.label + ': which'}
                        value={scope}
                        onChange={(option) => setScopes({ ...scopes, [kind.id]: option })}
                        options={offered.map((option) => ({
                          value: option,
                          label: `${scopeLabels[option]} · ${kind.plans[option]?.count ?? 0}`,
                        }))}
                      />
                    </span>
                  ) : undefined
                }
              />
              {checked.has(kind.id) && kind.warning && (
                <p data-part='clear-warning' className='m-0 pr-3 pb-2 pl-10 text-xs/[1.45] text-risk'>
                  {kind.warning}
                </p>
              )}
            </div>
          );
        })}
      </ChoiceList>
      {gone.length > 0 && (
        <ul
          data-part='clear-gone'
          aria-label='What goes'
          className="m-0 grid list-none gap-1 rounded-md bg-tone-tint px-3 py-2 [--tone:var(--destructive)] [&_li]:font-mono [&_li]:text-xs [&_li]:[overflow-wrap:anywhere] [&_li]:before:text-destructive [&_li]:before:content-['−_']"
        >
          {gone.map((path) => (
            <li key={path}>{path}</li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
