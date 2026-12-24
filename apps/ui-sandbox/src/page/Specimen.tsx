// What a section draws its specimens in: a panel of them, each named by the state it shows, or a grid of a
// primitive's variants (down) by its states (across). The labels are the point: "every state" is read off the
// page, never guessed from two buttons that look alike.
import type { ReactNode } from 'react';
import { cn } from '@quiver/ui/cn.ts';

/** The surface a section's specimens sit on. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      data-part='panel'
      className={cn('flex flex-wrap items-start gap-6 rounded-xl border border-border bg-card p-4', className)}
    >
      {children}
    </div>
  );
}

interface SpecimenProps {
  label: string;
  /** Takes the panel's whole width: a bar across a window, a crash screen */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}

/** One specimen, with the state it shows named under it. */
export function Specimen({ label, wide, className, children }: SpecimenProps) {
  return (
    <figure
      data-part='specimen'
      className={cn(
        'm-0 grid min-w-0 content-start gap-2',
        wide ? 'w-full grid-cols-[minmax(0,1fr)]' : 'justify-items-start',
      )}
    >
      <div className={cn('flex flex-wrap items-center gap-2', className)}>{children}</div>
      <figcaption className='font-mono text-xs text-faint'>{label}</figcaption>
    </figure>
  );
}

export interface GridRow {
  /** The variant the row shows */
  label: string;
  /** One cell per column, in the columns' order */
  cells: ReactNode[];
}

/** A primitive's variants down and its states across, both named. */
export function StateGrid({ columns, rows }: { columns: string[]; rows: GridRow[] }) {
  return (
    <div data-part='state-grid' className='overflow-x-auto rounded-xl border border-border bg-card p-4'>
      <div
        className='grid items-center gap-x-6 gap-y-3'
        style={{ gridTemplateColumns: `max-content repeat(${columns.length}, max-content)` }}
      >
        <span />
        {columns.map((column) => (
          <span key={column} data-part='grid-column' className='font-mono text-xs text-faint'>
            {column}
          </span>
        ))}
        {rows.map((row) => [
          <span key={row.label} data-part='grid-row' className='pr-2 font-mono text-xs text-muted-foreground'>
            {row.label}
          </span>,
          ...row.cells.map((cell, index) => (
            <div key={row.label + '/' + columns[index]} data-part='grid-cell' className='flex items-center'>
              {cell}
            </div>
          )),
        ])}
      </div>
    </div>
  );
}
