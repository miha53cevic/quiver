import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { Badge } from './shadcn/badge.tsx';

interface CountProps {
  /** A number, as it's read: 3, 12, 99+ */
  children: ReactNode;
  className?: string;
  /** Data attributes, for the page's own use (`data-part`, which replaces its own) */
  [data: `data-${string}`]: string | undefined;
}

/**
 * How many of something wait (open decisions, open pull requests): shadcn's secondary Badge in its round count form,
 * one digit a circle, more a pill. Where it sits (on an icon's corner) is the page's, by `className`.
 */
export function Count({ children, className, ...data }: CountProps) {
  return (
    <Badge
      variant='secondary'
      data-part='count'
      {...data}
      className={cn('h-4 min-w-4 rounded-full px-1 font-mono tabular-nums', className)}
    >
      {children}
    </Badge>
  );
}
