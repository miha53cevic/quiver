// A strip that says something is wrong, across the top of what it's about: floorplan's planner stopped or a
// change not saved, sprig's rebase paused. In its tone: an icon, a bold word, a muted line cut off to one, and
// what to do about it at its end. Where it sits (over the pane, in a bar) is the page's, by `className`; one
// that sits in the page rather than over it is `inset`.

import type { CSSProperties, ReactNode } from 'react';
import { cn } from './cn.ts';
import { Alert, AlertAction, AlertDescription, AlertTitle } from './shadcn/alert.tsx';

/** A Banner's tint over the page's surface, for what continues it below (sprig's bar's warning under its row) */
export const BANNER_INSET = 'bg-[color-mix(in_oklab,var(--tone)_var(--tint),var(--card))]';

interface BannerProps {
  /** Its color, for the icon, the word, the tint and the line under it: a signal (`var(--risk)`). Red by default */
  tone?: string;
  icon: ReactNode;
  /** What's wrong, in a word or three: "Not saved". Without one, the line is the whole message, in the text's color */
  title?: ReactNode;
  /** The rest, muted, on one line, cut off with an ellipsis (or, with `wrap`, on as many as it has) */
  children?: ReactNode;
  /** The line keeps its own breaks and wraps instead of being cut: an error message's lines */
  wrap?: boolean;
  /**
   * An alarm (`role='alert'`), the default. False where it's a question, or where a live region around it already
   * says it (sprig's bar)
   */
  alert?: boolean;
  /** It sits in the page (sprig's bar), not over it: its tint is over the surface, not the raised one */
  inset?: boolean;
  /** At its end: ui/Button, size xs */
  actions?: ReactNode;
  className?: string;
  /** Data attributes, for the page's own use (`data-kind`) */
  [data: `data-${string}`]: string | undefined;
}

/** On shadcn's Alert, laid out as a strip across what it's about rather than a card. */
export function Banner({
  tone = 'var(--destructive)',
  icon,
  title,
  children,
  wrap = false,
  alert = true,
  inset = false,
  actions,
  className,
  ...data
}: BannerProps) {
  return (
    <Alert
      data-part='banner'
      {...data}
      role={alert ? 'alert' : undefined}
      style={{ '--tone': tone } as CSSProperties}
      className={cn(
        // the tint over the raised surface, not over what's under it: the strip can float over the page
        // shadcn's Alert keeps room on the right for an action it places in the corner; a Banner's actions are in
        // its row, so the room goes back to the row's padding
        'flex min-h-9 items-center gap-2 rounded-none border-0 border-b border-tone-line px-4 py-1 text-xs text-foreground has-data-[slot=alert-action]:pr-4',
        inset ? BANNER_INSET : 'bg-[color-mix(in_oklab,var(--tone)_var(--tint),var(--popover))]',
        className,
      )}
    >
      <span data-part='banner-icon' className='inline-flex flex-none text-tone'>
        {icon}
      </span>
      {title !== undefined && (
        <AlertTitle data-part='banner-title' className='flex-none font-semibold text-tone'>
          {title}
        </AlertTitle>
      )}
      <AlertDescription
        data-part='banner-text'
        className={cn(
          'min-w-0 flex-1 text-xs text-wrap md:text-wrap',
          wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : 'truncate',
          title === undefined ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {children}
      </AlertDescription>
      {actions && (
        <AlertAction data-part='banner-actions' className='static flex flex-none items-center gap-2'>
          {actions}
        </AlertAction>
      )}
    </Alert>
  );
}
