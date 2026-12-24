// A section's head in a pane (the sidebar's Local, Worktrees, Stashes; a detail's files and commits): a Disclosure
// that folds it, in the eyebrow's small capitals, with its count, and its actions beside it (a button can't hold
// them). Under the pointer, the head shows the actions that wait for it (`group-hover/head`).
import type { ReactNode } from 'react';
import { cn } from '@quiver/ui/cn.ts';
import { Disclosure } from '@quiver/ui/Disclosure.tsx';

interface SectionHeadProps {
  title: ReactNode;
  count?: number;
  open: boolean;
  onToggle: () => void;
  /** At its end: ghost Buttons (size xs), or a fact */
  children?: ReactNode;
  className?: string;
}

export function SectionHead({ title, count, open, onToggle, children, className }: SectionHeadProps) {
  return (
    <div data-part='section-head' className={cn('group/head flex items-center gap-1 px-2 pt-3 pb-1', className)}>
      <Disclosure
        open={open}
        onClick={onToggle}
        className='eyebrow min-w-0 flex-1 gap-1 px-1 py-0 text-xs font-normal text-muted-foreground'
      >
        {title}
        {count !== undefined && <span className='text-faint'>{count}</span>}
      </Disclosure>
      {children}
    </div>
  );
}
