// A list of names in one box: the chips, then the caret. Typing filters a list of suggestions under
// it (⏎ picks the highlighted one, or adds what's typed when nothing matches); ⌫ on an empty field
// removes the last chip, × removes one. react-select's multi mode, on the design system's tokens: the box is
// Field's (its border, surface and focus), each chip is a Tag, and the list is a menu's surface and rows.

import { useId, useRef, useState } from 'react';
import { cn } from './cn.ts';
import { FLOAT, ITEM } from './Menu.tsx';
import { Tag } from './Tag.tsx';

interface ChipSelectProps {
  /** Its accessible name */
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  /** Suggestions as you type; any other name can still be added with ⏎ */
  options?: string[];
  /** A name that's always first and can't be removed, with a word after it ("default") */
  fixed?: { name: string; note: string };
  placeholder?: string;
  className?: string;
}

export function ChipSelect({ label, values, onChange, options = [], fixed, placeholder, className }: ChipSelectProps) {
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const typed = draft.trim();
  const taken = new Set([...values, ...(fixed ? [fixed.name] : [])]);
  const matches = options.filter((name) => !taken.has(name) && name.toLowerCase().includes(typed.toLowerCase()));
  // what's typed, offered as it is when it isn't a suggestion or already in
  const addTyped = typed && !taken.has(typed) && !matches.includes(typed);
  const items = [...matches.map((name) => ({ name, add: false })), ...(addTyped ? [{ name: typed, add: true }] : [])];
  const shown = open && items.length > 0;
  const active = Math.min(index, items.length - 1);

  const add = (name: string) => {
    if (name && !taken.has(name)) onChange([...values, name]);
    setDraft('');
    setIndex(0);
  };
  const remove = (name: string) => onChange(values.filter((value) => value !== name));

  return (
    <div className={cn('relative w-full max-w-[320px]', className)} data-part='chip-select'>
      <div
        className='flex w-full cursor-text flex-wrap items-center gap-1 rounded-lg border border-line-strong bg-surface p-1 [transition:border-color_var(--motion)] focus-within:border-field-focus'
        onMouseDown={(event) => {
          // a chip's ×: it removes the chip, and opens nothing
          if (event.target instanceof Element && event.target.closest('button')) return;
          if (event.target !== input.current) event.preventDefault();
          input.current?.focus();
          setOpen(true);
        }}
      >
        {fixed && (
          <Tag mono className='text-text'>
            {fixed.name}
            <span className='font-sans text-muted'>{fixed.note}</span>
          </Tag>
        )}
        {values.map((name) => (
          <Tag key={name} mono className='text-text' onRemove={() => remove(name)} removeLabel={`Remove ${name}`}>
            {name}
          </Tag>
        ))}
        <input
          ref={input}
          role='combobox'
          aria-label={label}
          aria-expanded={shown}
          aria-controls={listId}
          className='h-[22px] min-w-[80px] flex-1 border-0 bg-transparent px-1 text-sm outline-none'
          placeholder={values.length || fixed ? '' : placeholder}
          value={draft}
          spellCheck={false}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            setDraft(event.target.value);
            setIndex(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add(shown ? items[active]!.name : typed);
            } else if (event.key === 'Backspace' && !draft && values.length) {
              remove(values.at(-1)!);
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              if (items.length) setIndex((active + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
            } else if (event.key === 'Escape' && shown) {
              // the list closes; the Escape goes no further (it would close Settings)
              event.stopPropagation();
              setOpen(false);
            }
          }}
        />
      </div>
      {shown && (
        <div
          id={listId}
          role='listbox'
          className={cn(
            FLOAT,
            'absolute top-[calc(100%+4px)] right-0 left-0 z-(--z-float) max-h-[220px] overflow-y-auto rounded-lg p-1 shadow-2',
          )}
          // a click in the list keeps the focus in the field
          onMouseDown={(event) => event.preventDefault()}
        >
          {items.map((item, itemIndex) => (
            <div
              key={(item.add ? '+' : '') + item.name}
              role='option'
              aria-selected={itemIndex === active}
              className={cn(
                ITEM,
                'cursor-default text-sm',
                itemIndex === active && 'bg-hover-bg',
                item.add && 'text-muted',
              )}
              onMouseEnter={() => setIndex(itemIndex)}
              onClick={() => add(item.name)}
            >
              <span className='min-w-0 truncate'>
                {item.add ? (
                  <>
                    Add “<span className='text-text'>{item.name}</span>”
                  </>
                ) : (
                  <span className='font-mono'>{item.name}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
