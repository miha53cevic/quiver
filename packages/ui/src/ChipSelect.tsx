// A list of names in one box, on shadcn's Combobox with chips (Base UI's, which brings the list, its keys and the
// highlight): the chips, then the field. Typing filters the suggestions under it; ⏎ picks the highlighted one, which
// is "Add …" for what's typed when no suggestion has it; ⌫ on an empty field removes the last chip, × removes one.

import { useState } from 'react';
import { X } from 'lucide-react';
import { Combobox as ComboboxPrimitive } from '@base-ui/react/combobox';
import { cn } from './cn.ts';
import { IconButton } from './IconButton.tsx';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from './shadcn/combobox.tsx';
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
  const anchor = useComboboxAnchor();
  const [draft, setDraft] = useState('');
  const typed = draft.trim();
  const taken = new Set([...values, ...(fixed ? [fixed.name] : [])]);
  const suggestions = options.filter((name) => !taken.has(name));
  // what's typed, offered as it is when it isn't a suggestion or already in
  const addTyped = typed !== '' && !taken.has(typed) && !suggestions.includes(typed);
  const items = addTyped ? [...suggestions, typed] : suggestions;

  return (
    <Combobox
      multiple
      autoHighlight
      items={items}
      value={values}
      onValueChange={(next: string[]) => {
        onChange(next.filter((name) => name !== fixed?.name));
        setDraft('');
      }}
      inputValue={draft}
      onInputValueChange={setDraft}
    >
      <ComboboxChips
        ref={anchor}
        data-part='chip-select'
        className={cn('w-full max-w-[320px] cursor-text rounded-xl bg-card p-1', className)}
      >
        {fixed && (
          <Tag mono className='text-foreground'>
            {fixed.name}
            <span className='font-sans text-muted-foreground'>{fixed.note}</span>
          </Tag>
        )}
        <ComboboxValue>
          {(chosen: string[]) =>
            chosen.map((name) => (
              <ComboboxChip key={name} showRemove={false} className='rounded-full pl-2 font-mono font-normal'>
                {name}
                <ComboboxPrimitive.ChipRemove
                  render={<IconButton size='xs' className='size-4' label={`Remove ${name}`} tip={false} />}
                >
                  <X size={11} />
                </ComboboxPrimitive.ChipRemove>
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput
          aria-label={label}
          placeholder={values.length || fixed ? '' : placeholder}
          spellCheck={false}
          className='h-6 min-w-20 bg-transparent px-1 text-xs text-foreground'
        />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name} className='text-xs'>
              {addTyped && name === typed ? (
                <span className='min-w-0 truncate text-muted-foreground'>
                  Add “<span className='text-foreground'>{name}</span>”
                </span>
              ) : (
                <span className='min-w-0 truncate font-mono'>{name}</span>
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
