import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { cn } from './cn.ts';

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

/** Text of more than one line to type (a question or a message to the agent). One line is Field. */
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
    <textarea
      {...props}
      ref={ref}
      value={value}
      data-part='textarea'
      className={cn(
        'min-h-0 w-full resize-none leading-[1.45] text-text placeholder:text-faint focus:outline-none',
        grow && 'max-h-[min(calc(var(--screen-h)*0.4),calc(8lh+16px))]',
        bare
          ? 'border-0 bg-transparent p-0'
          : 'rounded-md border border-line-strong bg-surface px-3 py-2 [transition:border-color_var(--motion)] focus:border-field-focus disabled:opacity-(--disabled)',
        mono && 'font-mono',
        className,
      )}
    />
  );
}
