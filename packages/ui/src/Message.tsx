import type { ReactNode, Ref } from 'react';
import { cn } from './cn.ts';

interface MessageProps {
  children: ReactNode;
  /** Written, not yet sent: it goes after the agent's reply (floorplan's queue). An outline, not a fill */
  queued?: boolean;
  /** About code that changed since (lens's Ask): faded */
  stale?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  /** Data attributes, for the page's own use (`data-part`, which replaces its own) */
  [data: `data-${string}`]: string | undefined;
}

/**
 * What the reader sent, in a conversation with the agent (lens's Ask, floorplan's chat): a muted bubble at the end
 * of the column. The agent's side is the page's own text, never a bubble.
 */
export function Message({ children, queued = false, stale = false, className, ref, ...data }: MessageProps) {
  return (
    <div
      data-part='message'
      {...data}
      ref={ref}
      data-queued={queued || undefined}
      data-stale={stale || undefined}
      className={cn(
        'flex max-w-[92%] flex-col gap-2 self-end rounded-lg px-3 py-2 text-sm',
        queued ? 'border border-dashed border-input' : 'bg-muted',
        stale && 'opacity-55',
        className,
      )}
    >
      {children}
    </div>
  );
}
