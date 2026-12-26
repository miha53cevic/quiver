import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn.ts';
import {
  Empty as EmptyState,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './shadcn/empty.tsx';

/** What would fill the pane, outlined: code lines (a code pane), list rows, a plan page, a thread of messages */
export type GhostKind = 'code' | 'rows' | 'page' | 'thread';

interface EmptyProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** Why it's empty or what to do */
  children?: ReactNode;
  /** A short name above the line */
  title?: ReactNode;
  /** A lucide icon, in shadcn's icon tile (or inline, at size sm) */
  icon?: ReactNode;
  /** In place of the icon, for a big pane: a faded outline of what would fill it */
  ghost?: GhostKind;
  /** Under the text: a CopyCommand, a Button */
  action?: ReactNode;
  /** md a pane's own (centered, the default) · sm one line in a list that came up empty (a filter, a search) */
  size?: 'sm' | 'md';
}

/**
 * Where a pane or a list has nothing to show, on shadcn's Empty: a title, why or what to do, a visual and an action.
 * Big panes take a `ghost`, drawers, dialogs and lists an `icon`. With only `children` it is a muted line in the
 * middle. It takes only its own height, as a line in a list does; `className='h-full'` fills a pane.
 */
export function Empty({ children, className, title, icon, ghost, action, size = 'md', ...props }: EmptyProps) {
  if (size === 'sm') {
    return (
      <div
        data-part='empty'
        data-size='sm'
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:flex-none',
          className,
        )}
        {...props}
      >
        {icon}
        <span className='min-w-0'>{children}</span>
      </div>
    );
  }
  if (!title && !icon && !ghost && !action) {
    return (
      <EmptyState
        data-part='empty'
        className={cn('flex-none py-12 text-xs text-muted-foreground', className)}
        {...props}
      >
        {children}
      </EmptyState>
    );
  }
  return (
    <EmptyState data-part='empty' className={cn('flex-none py-10', className)} {...props}>
      <EmptyHeader>
        {ghost ? (
          <EmptyMedia>
            <Ghost kind={ghost} />
          </EmptyMedia>
        ) : icon ? (
          <EmptyMedia variant='icon' className='text-muted-foreground'>
            {icon}
          </EmptyMedia>
        ) : null}
        {title && <EmptyTitle data-part='empty-title'>{title}</EmptyTitle>}
        {children && <EmptyDescription className='text-xs/relaxed'>{children}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </EmptyState>
  );
}

// each line further down fainter: the outline trails off rather than ending in a box
const FADE = ['opacity-100', 'opacity-70', 'opacity-45', 'opacity-25'];
const BAR = 'h-2 rounded-full bg-muted';

/** Still, unlike a skeleton: it's the shape of what isn't there, not of what's coming. */
function Ghost({ kind }: { kind: GhostKind }) {
  if (kind === 'rows') {
    return (
      <div aria-hidden data-part='ghost' data-ghost={kind} className='grid w-[220px] gap-1'>
        {['w-4/5', 'w-3/5', 'w-2/3'].map((width, i) => (
          <div
            key={width}
            className={clsx('grid h-6 grid-cols-[12px_28px_minmax(0,1fr)] items-center gap-2 px-2', FADE[i])}
          >
            <span className='size-3 rounded-full bg-muted' />
            <span className={BAR} />
            <span className={clsx(BAR, width)} />
          </div>
        ))}
      </div>
    );
  }
  if (kind === 'code') {
    // [indent, width]: a function's shape, its third line the changed one
    const lines = [
      ['pl-0', 'w-1/2'],
      ['pl-4', 'w-3/4'],
      ['pl-4', 'w-2/3'],
      ['pl-8', 'w-1/2'],
      ['pl-0', 'w-1/4'],
    ] as const;
    return (
      <div aria-hidden data-part='ghost' data-ghost={kind} className='grid w-[240px] gap-2'>
        {lines.map(([indent, width], i) => (
          <div key={i} className={clsx('grid grid-cols-[16px_minmax(0,1fr)] items-center gap-3', FADE[Math.min(i, 3)])}>
            <span className={clsx(BAR, 'opacity-60')} />
            <span className={indent}>
              <span className={clsx(BAR, 'block', width, i === 2 && 'bg-primary/25')} />
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (kind === 'page') {
    return (
      <div
        aria-hidden
        data-part='ghost'
        data-ghost={kind}
        className='grid w-[200px] gap-2 rounded-lg p-3 ring-1 ring-foreground/10'
      >
        <span className='h-3 w-1/2 rounded-full bg-muted' />
        <span className={clsx(BAR, 'w-full opacity-70')} />
        <span className={clsx(BAR, 'w-4/5 opacity-70')} />
        <div className='mt-1 grid grid-cols-2 gap-2 opacity-45'>
          <span className='h-8 rounded-md bg-muted' />
          <span className='h-8 rounded-md bg-muted' />
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden data-part='ghost' data-ghost={kind} className='grid w-[200px] gap-2'>
      <span className='h-6 w-3/5 justify-self-end rounded-lg bg-muted' />
      <span className={clsx(BAR, 'w-4/5 opacity-70')} />
      <span className={clsx(BAR, 'w-2/3 opacity-70')} />
      <span className='h-6 w-2/5 justify-self-end rounded-lg bg-muted opacity-45' />
    </div>
  );
}
