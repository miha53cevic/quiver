import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from './cn.ts';
import { ListRow } from './ListRow.tsx';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from './shadcn/field.tsx';

interface SettingRowProps {
  label: ReactNode;
  /** The control's id, when clicking the label should work it (a switch) */
  htmlFor?: string;
  hint?: ReactNode;
  hintId?: string;
  disabled?: boolean;
  /** The controls one under another, at the end (a field and an option beside it), instead of in a row */
  stack?: boolean;
  /** The row's room where it sits (a settings page wider than a dialog) */
  className?: string;
  /** The control, and a keycap before it when it has a key */
  children?: ReactNode;
}

/**
 * One setting, on shadcn's horizontal Field: its name and a line on what it does, its control at the end. Rows stack
 * with a line between.
 */
export function SettingRow({ label, htmlFor, hint, hintId, disabled, stack, className, children }: SettingRowProps) {
  return (
    <Field
      orientation='horizontal'
      data-part='setting'
      data-disabled={disabled || undefined}
      className={cn(
        'items-center gap-3 border-b border-border py-2 last:border-b-0 data-disabled:opacity-50',
        className,
      )}
    >
      <FieldContent className='min-w-0 gap-0'>
        {htmlFor ? (
          <FieldLabel htmlFor={htmlFor} className='font-normal'>
            {label}
          </FieldLabel>
        ) : (
          <FieldTitle className='font-normal'>{label}</FieldTitle>
        )}
        {hint && (
          <FieldDescription id={hintId} className='text-xs/[1.45] text-faint [&_code]:text-muted-foreground'>
            {hint}
          </FieldDescription>
        )}
      </FieldContent>
      {children && (
        <div
          data-part='setting-controls'
          className={cn(
            'flex min-w-0 flex-none items-center gap-2 [&_kbd]:text-muted-foreground',
            stack && 'flex-col items-end',
          )}
        >
          {children}
        </div>
      )}
    </Field>
  );
}

/** A settings page's small-caps heading, over its rows */
export function SettingsTitle({ children }: { children: ReactNode }) {
  return <h3 className='eyebrow mt-0 mb-1'>{children}</h3>;
}

interface SettingsNavProps {
  /** What the pages are, for a screen reader: "Settings" */
  label: string;
  /** Its items and group labels; a spacer (`flex-1`) puts what follows at its foot */
  children: ReactNode;
  /** Its place's own (a pane's surface, its type size) */
  className?: string;
}

/**
 * A settings page's pages, a column at its side (lens's Settings dialog, sprig's Settings screen): a vertical
 * tablist of SettingsNavItems, ↑ and ↓ moving through them as through any tabs. The page beside it is the
 * place's own, a `role='tabpanel'` labelled by the picked item's id.
 */
export function SettingsNav({ label, children, className }: SettingsNavProps) {
  // the rows are the page's own buttons (an item picks on click): a key clicks the next one and focuses it
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
    const at = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    const next = tabs[(at + step + tabs.length) % tabs.length];
    if (!next) return;
    event.preventDefault();
    next.click();
    next.focus();
  };
  return (
    <div
      data-part='settings-nav'
      role='tablist'
      aria-orientation='vertical'
      aria-label={label}
      className={cn('flex w-44 flex-none flex-col gap-1 border-r border-border p-2', className)}
      onKeyDown={onKey}
    >
      {children}
    </div>
  );
}

interface SettingsNavItemProps {
  /** The tab's id: the page beside it names it in `aria-labelledby` */
  id: string;
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}

/** One page in a SettingsNav: a list row, picked while its page shows. */
export function SettingsNavItem({ id, selected, onSelect, children }: SettingsNavItemProps) {
  return (
    <ListRow
      data-part='settings-tab'
      id={id}
      role='tab'
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      selected={selected}
      className='truncate px-2 py-1'
      onClick={onSelect}
    >
      {children}
    </ListRow>
  );
}

/** A label over some of a SettingsNav's items (sprig's App, This repository), in small capitals */
export function SettingsNavGroup({ children }: { children: ReactNode }) {
  return (
    <div data-part='settings-nav-group' className='eyebrow px-2 pt-4 pb-1 first:pt-1'>
      {children}
    </div>
  );
}
