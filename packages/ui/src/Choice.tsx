import type { ReactNode } from 'react';
import clsx from 'clsx';
import { cn } from './cn.ts';
import { tipAttrs } from './Tip.tsx';
import { listRow } from './ListRow.tsx';
import { Checkbox as Tick } from './shadcn/checkbox.tsx';
import { RadioGroup, RadioGroupItem } from './shadcn/radio-group.tsx';

/**
 * The mark, as shadcn draws it: a radio for one of the list, a tick for each on its own. Base UI's radio reads its
 * group's value, and a Choice knows only whether it's picked, so each radio sits in a group of its own that adds no
 * box (`contents`): picking one is its onChange(true), and the page unpicks the rest, as with native radios.
 */
function Mark({
  type,
  id,
  name,
  checked,
  disabled,
  onChange,
}: {
  type: 'radio' | 'checkbox';
  id?: string;
  name?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  if (type === 'checkbox') {
    return (
      <Tick
        data-part='choice-checkbox'
        id={id}
        name={name}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => onChange(next)}
      />
    );
  }
  return (
    <RadioGroup
      className='contents'
      name={name}
      value={checked ? 'on' : null}
      disabled={disabled}
      onValueChange={() => onChange(true)}
    >
      <RadioGroupItem data-part='choice-radio' id={id} value='on' />
    </RadioGroup>
  );
}

interface ChoiceProps {
  /** radio: one of the list (the picker's changes, a decision's options) · checkbox: each on its own (what a dialog clears) */
  type: 'radio' | 'checkbox';
  id?: string;
  /** The radios' group */
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** The choice itself, in bold */
  label: ReactNode;
  /** Under it, quieter: what picking it means */
  hint?: ReactNode;
  /** On the right: a count, or the field the choice needs */
  meta?: ReactNode;
  className?: string;
  /** A radio: clicked again once picked, it unpicks (onChange(false)) */
  toggle?: boolean;
  /** Data attributes, for the page's own use (`data-range`) */
  [data: `data-${string}`]: string | undefined;
}

/**
 * A choice that looks like a row (ui/ListRow), the whole of it one target, with shadcn's radio or checkbox at its
 * start: picked, it takes the selected look. In a `ChoiceList`.
 */
export function Choice({
  type,
  id,
  name,
  checked,
  onChange,
  disabled,
  label,
  hint,
  meta,
  className,
  toggle,
  ...data
}: ChoiceProps) {
  return (
    <label
      {...data}
      {...listRow(
        checked,
        clsx(
          // its own input's ring only: a field in the row (the picker's custom arguments) is the field's
          'group/choice relative grid cursor-pointer grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 data-disabled:cursor-default data-disabled:opacity-50',
          className,
        ),
      )}
      data-part='choice'
      data-checked={checked || undefined}
      data-disabled={disabled || undefined}
      // a picked radio fires no change when clicked again. Every click on the row reaches the radio's hidden input
      // (the label passes it on), and Base UI stops it there, so it's caught on the way down
      onClickCapture={
        toggle && type === 'radio' && checked
          ? (event) => (event.target as HTMLInputElement).type === 'radio' && onChange(false)
          : undefined
      }
    >
      <Mark type={type} id={id} name={name} checked={checked} disabled={disabled} onChange={onChange} />
      <span className='grid min-w-0'>
        <span className='flex items-center gap-2 font-semibold text-foreground'>{label}</span>
        {hint !== undefined && (
          <span
            data-part='choice-sub'
            className='overflow-hidden text-xs text-ellipsis whitespace-nowrap text-muted-foreground'
          >
            {hint}
          </span>
        )}
      </span>
      {meta !== undefined && (
        <span data-part='choice-meta' className='text-xs whitespace-nowrap text-faint'>
          {meta}
        </span>
      )}
    </label>
  );
}

interface ChoiceListProps {
  /** radio: the list is one pick (a radiogroup) · checkbox: a group of ticks */
  type: 'radio' | 'checkbox';
  label: string;
  children: ReactNode;
}

/** The rows of choices, close together. */
export function ChoiceList({ type, label, children }: ChoiceListProps) {
  return (
    <div
      data-part='choice-list'
      className='grid gap-1'
      role={type === 'radio' ? 'radiogroup' : 'group'}
      aria-label={label}
    >
      {children}
    </div>
  );
}

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Its key, taught by a tooltip (New branch's ⌘⏎ flips "switch to it") */
  shortcut?: string;
  className?: string;
  children: ReactNode;
}

/**
 * A tick and its words, inline, on shadcn's Checkbox: an option beside a field or a button ("Also delete on origin").
 * A list of them, each a row with a hint, is Choice's.
 */
export function Checkbox({ checked, onChange, disabled, shortcut, className, children }: CheckboxProps) {
  return (
    <label
      data-part='checkbox'
      data-checked={checked || undefined}
      data-disabled={disabled || undefined}
      {...tipAttrs('', { shortcut, side: 'end' })}
      className={cn(
        'relative inline-flex flex-none cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground data-checked:text-foreground data-disabled:cursor-default data-disabled:opacity-50',
        className,
      )}
    >
      <Tick checked={checked} disabled={disabled} onCheckedChange={(next) => onChange(next)} />
      {children}
    </label>
  );
}
