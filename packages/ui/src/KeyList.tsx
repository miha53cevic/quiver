// A list of keyboard shortcuts, as a ? dialog shows them: groups under small-caps headings, laid out in up
// to two columns, each row what a key does and its keys. The app keeps its own keys and its own dialog.
import { Fragment, type ReactNode } from 'react';
import { cn } from './cn.ts';
import { Kbd } from './Kbd.tsx';
import { Tag } from './Tag.tsx';

/** A capital letter is that letter with shift: "N" reads as ⇧ N, not as n again. */
export function keycap(key: string): string {
  return /^[A-Z]$/.test(key) ? '⇧' + key : key;
}

/** The groups, side by side when there's room for two of them (320px each) */
export function KeyGroups({ children }: { children: ReactNode }) {
  return (
    <div data-part='key-groups' className='columns-[2_320px] gap-x-12'>
      {children}
    </div>
  );
}

interface KeyGroupProps {
  /** Its heading; a list of one group may have none */
  label?: string;
  /** For the page's own use (data-group): which group it is */
  id?: string;
  /** The group the reader is in now: its heading in the accent, with "you are here" */
  here?: boolean;
  /** After the heading: what limits the group (a Tag: "diff only") */
  badges?: ReactNode;
  children: ReactNode;
}

export function KeyGroup({ label, id, here, badges, children }: KeyGroupProps) {
  return (
    <section data-part='key-group' data-group={id} data-here={here || undefined} className='mb-5 break-inside-avoid'>
      {label && (
        <h3 className='m-0 mb-1 flex items-center gap-2'>
          <span className={cn('eyebrow', here && 'text-primary')}>{label}</span>
          {here && <Tag color='var(--primary)'>you are here</Tag>}
          {badges}
        </h3>
      )}
      {children}
    </section>
  );
}

interface KeyRowProps {
  /** What the keys do */
  action: ReactNode;
  /** When, or what else, in fainter words after it */
  hint?: ReactNode;
  /** After the hint: what limits the row (a Tag) */
  badges?: ReactNode;
  /** Each a combo Kbd reads ("⌘K", "Esc"); a capital letter is shown with ⇧. More than one: any of them */
  keys: string[];
}

export function KeyRow({ action, hint, badges, keys }: KeyRowProps) {
  return (
    <div
      data-part='key-row'
      className='grid min-h-8 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border last:border-b-0'
    >
      <span className='min-w-0 text-foreground'>
        {action}
        {hint && <span className='ml-2 text-xs text-faint'>{hint}</span>}
        {badges}
      </span>
      {/* one cell for all of a row's keys: j and k side by side, never stacked */}
      <span data-part='key-combos' className='inline-flex items-center gap-2 whitespace-nowrap'>
        {keys.map((key, keyIndex) => (
          <Fragment key={key}>
            {keyIndex > 0 && <span className='text-faint'>/</span>}
            <Kbd combo={keycap(key)} />
          </Fragment>
        ))}
      </span>
    </div>
  );
}
