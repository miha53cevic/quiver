import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Tabs, TabsList, TabsTrigger, tabsListVariants } from './shadcn/tabs.tsx';
import { ToggleGroup, ToggleGroupItem } from './shadcn/toggle-group.tsx';
import { tipAttrs } from './Tip.tsx';

interface Option<T> {
  value: T;
  label: ReactNode;
  /** Its tooltip */
  tip?: string;
  /** Its key, in its tooltip */
  shortcut?: string;
  /** Its name, when the label doesn't say it (an icon and a count) */
  ariaLabel?: string;
  id?: string;
  /** Before the label */
  icon?: ReactNode;
  /** After the label: a dot that says something new waits there */
  badge?: ReactNode;
}

interface SegmentedProps<T extends string | number> {
  id?: string;
  /** What is being picked: the group's accessible name */
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** A control height: sm a setting among others (the fold level) · md a row of its own (a filter along a sidebar) · lg what a whole screen switches on */
  size?: 'sm' | 'md' | 'lg';
  /** The options are tabs: each shows a panel of its own (the ? help's) */
  tabs?: boolean;
  /** The options share the whole width (a filter along a sidebar) */
  fill?: boolean;
  /** Each option is an icon alone (its name in `ariaLabel` and `tip`): square, as narrow as an IconButton */
  icons?: boolean;
}

/**
 * One of a few values, side by side (the fold level, Code | Summary): shadcn's ToggleGroup, one pressed at a time,
 * or its Tabs when each option shows a panel of its own. A value no option has picks none: a filter that's off.
 *
 * Both wear the Tabs' look: a muted track, the picked option raised. The ToggleGroup's own (the pressed one bg-muted,
 * nothing else) is a shade off a dialog's --popover, so in settings no option looked picked. TabsList's classes are
 * exported (tabsListVariants); TabsTrigger's aren't, and key on data-active, which a Toggle never has, so the raised
 * look is written out below on aria-pressed, in TabsTrigger's values.
 */
export function Segmented<T extends string | number>({
  id,
  label,
  options,
  value,
  onChange,
  size = 'sm',
  tabs = false,
  fill = false,
  icons = false,
}: SegmentedProps<T>) {
  // Base UI's values are strings: an option is found again by its own
  const byKey = new Map(options.map((option) => [String(option.value), option.value]));
  const pick = (key: unknown) => {
    const picked = byKey.get(String(key));
    if (picked !== undefined) onChange(picked);
  };
  const height = { sm: 'h-7', md: 'h-8', lg: 'h-9' }[size];
  // shadcn's list sets its own height through its Tabs' orientation, which this takes back
  const listHeight = {
    sm: 'group-data-horizontal/tabs:h-7',
    md: 'group-data-horizontal/tabs:h-8',
    lg: 'group-data-horizontal/tabs:h-9',
  }[size];
  const inner = (option: Option<T>) => (
    <>
      {option.icon}
      {/* one flex item: the gap is between it and its icon or badge, never inside it ("All 69") */}
      <span className='whitespace-nowrap'>{option.label}</span>
      {option.badge}
    </>
  );
  if (tabs) {
    return (
      <Tabs value={String(value)} onValueChange={pick} className={clsx('gap-0', fill ? 'w-full' : 'flex-none')}>
        <TabsList
          data-part='seg'
          data-size={size}
          id={id}
          aria-label={label}
          className={clsx(listHeight, fill && 'w-full')}
        >
          {options.map((option) => (
            <TabsTrigger
              key={option.value}
              id={option.id}
              value={String(option.value)}
              data-value={option.value}
              className={clsx('text-xs', size === 'lg' && 'px-4')}
              {...tipAttrs(option.tip, { shortcut: option.shortcut })}
              aria-label={option.ariaLabel}
            >
              {inner(option)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    );
  }
  return (
    <ToggleGroup
      data-part='seg'
      data-size={size}
      id={id}
      aria-label={label}
      size={{ sm: 'sm', md: 'default', lg: 'lg' }[size] as 'sm' | 'default' | 'lg'}
      spacing={1}
      value={byKey.has(String(value)) ? [String(value)] : []}
      // one is always picked: pressing the picked one again leaves it so
      onValueChange={(picked) => picked.length > 0 && pick(picked[0])}
      className={clsx(tabsListVariants(), 'gap-0', height, fill ? 'w-full' : 'flex-none')}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          id={option.id}
          value={String(option.value)}
          data-value={option.value}
          className={clsx(
            'h-full border border-transparent text-xs text-muted-foreground hover:bg-transparent hover:text-foreground',
            'aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm',
            'dark:aria-pressed:border-input dark:aria-pressed:bg-input/30',
            size === 'lg' && 'px-4',
            fill && 'flex-1',
            icons && 'aspect-square min-w-0 px-0',
          )}
          {...tipAttrs(option.tip, { shortcut: option.shortcut })}
          aria-label={option.ariaLabel}
        >
          {inner(option)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
