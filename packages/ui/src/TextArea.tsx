import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { cn } from './cn.ts';
import { Textarea } from './shadcn/textarea.tsx';

interface TextAreaProps extends ComponentProps<'textarea'> {
  /** The code's font */
  mono?: boolean;
  /** No border or padding of its own: it sits in a box that has them (floorplan's dock composer) */
  bare?: boolean;
  /**
   * It starts at its `rows` and grows with what's typed, up to about 8 lines (40% of the window at most), then
   * scrolls. Off, it keeps its `rows` (and a box the reader resizes by hand stays as they left it).
   */
  grow?: boolean;
}

/**
 * Text of more than one line to type (a question or a message to the agent), on shadcn's Textarea. One line is Field.
 */
export function TextArea({ mono, bare, grow = false, className, value, ...props }: TextAreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // as tall as its text: measured from nothing, so it shrinks too (after a send empties it). An effect, as the
  // height can only be read once the new text is in the DOM.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!grow || !element) return;
    element.style.height = 'auto';
    // not laid out yet (in a dialog that opens after it mounts): its rows hold until the next measure
    if (!element.checkVisibility()) return;
    const border = element.offsetHeight - element.clientHeight;
    element.style.height = element.scrollHeight + border + 'px';
  }, [grow, value]);
  return (
    <Textarea
      {...props}
      ref={ref}
      value={value}
      data-part='textarea'
      className={cn(
        // its height is grow's, or its rows: not the content's (field-sizing)
        // what's typed reads as text wherever it sits: shadcn's Textarea has no color of its own
        'field-sizing-fixed min-h-0 resize-none leading-[1.45] text-foreground',
        grow && 'max-h-[min(calc(var(--screen-h)*0.4),calc(8lh+16px))]',
        bare && 'rounded-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 dark:bg-transparent',
        mono && 'font-mono',
        className,
      )}
    />
  );
}
