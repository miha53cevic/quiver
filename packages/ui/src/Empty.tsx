import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { Empty as EmptyState } from './shadcn/empty.tsx';

interface EmptyProps {
  children: ReactNode;
  className?: string;
}

/**
 * Where a pane or a list has nothing to show, on shadcn's Empty: a muted line in the middle, saying why or what to
 * do. It takes only its own height, as a line in a list does.
 */
export function Empty({ children, className }: EmptyProps) {
  return (
    <EmptyState data-part='empty' className={cn('flex-none py-12 text-xs text-muted-foreground', className)}>
      {children}
    </EmptyState>
  );
}
