import type { ReactNode } from 'react';
import { cn } from './cn.ts';

interface EmptyProps {
  children: ReactNode;
  className?: string;
}

/** Where a pane or a list has nothing to show: a muted line in the middle, saying why or what to do. */
export function Empty({ children, className }: EmptyProps) {
  return (
    <div data-part='empty' className={cn('px-4 py-8 text-center text-sm text-muted', className)}>
      {children}
    </div>
  );
}
