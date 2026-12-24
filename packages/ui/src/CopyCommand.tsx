import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Check, Copy } from 'lucide-react';
import { cn } from './cn.ts';
import { rollLabel, rollSwap } from './motion.ts';
import { tipAttrs } from './Tip.tsx';

// the hover tint over its own surface, as ui/Button's: the selected look is for what's picked
const COPY_COMMAND =
  'max-w-full cursor-pointer items-center rounded-sm border text-foreground [transition:background_var(--motion),border-color_var(--motion)] [&_svg]:flex-none [&_svg]:text-muted-foreground hover:[&_svg]:text-primary';
const INLINE =
  'inline-flex gap-1 border-input bg-muted pr-1 pl-2 align-baseline font-mono text-xs/[1.6] hover:[background:linear-gradient(var(--accent),var(--accent)),var(--muted)]';
// no box until the pointer: a value in a row or a line of facts (a sha), in its place's type and color
const QUIET =
  'inline-flex gap-1 border-transparent px-1 -mx-1 font-mono text-xs text-inherit hover:bg-accent hover:text-foreground';
// its own row
const BLOCK =
  'my-3 flex w-full justify-between gap-2 border-border bg-card px-3 py-2 font-mono text-sm/[1.6] hover:[background:linear-gradient(var(--accent),var(--accent)),var(--card)]';

interface CopyCommandProps {
  command: string;
  /** its own row (the empty Summary page) instead of inline in a sentence */
  block?: boolean;
  /** a block that grows to as many lines as the command needs (a long one the reader should read first) instead of cutting it off */
  wrap?: boolean;
  /** what it shows, when the whole command is too long for its place (a header's row); the whole command is copied, and its tooltip; without it, the tooltip shows only while the command is cut off */
  shown?: string;
  /** no box until the pointer, and "Copied" rolls in while it's copied: a value in its place (a sha in a row) */
  quiet?: boolean;
  className?: string;
}

/**
 * A command to run in the agent, or a value to paste elsewhere (`quiet`): click it to copy it. The copy icon turns
 * into a check once it's copied; a quiet one's words roll to "Copied" too. The click does nothing else (a row it
 * sits in isn't picked).
 */
export function CopyCommand({
  command,
  block = false,
  wrap = false,
  shown,
  quiet = false,
  className,
}: CopyCommandProps) {
  const [copied, setCopied] = useState(false);
  const lines = block && wrap;
  // wrapped, the icon sits on the first line: its line height less the icon's, halved
  const Icon = copied ? Check : Copy;
  const label = useRef<HTMLSpanElement>(null);
  const was = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (quiet && was.current !== null) rollLabel(label.current, was.current, copied ? 'up' : 'down');
    was.current = label.current?.textContent ?? null;
  }, [copied]);
  const copy = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const text = label.current!;
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // no clipboard (an insecure origin, a denied permission): select it for Ctrl C
      getSelection()?.selectAllChildren(text);
    }
  };
  return (
    <button
      type='button'
      data-part='copy-cmd'
      data-copied={copied || undefined}
      data-wrap={lines || undefined}
      {...tipAttrs(command, { cut: !shown })}
      className={cn(
        COPY_COMMAND,
        quiet ? QUIET : block ? BLOCK : INLINE,
        lines && 'items-start text-left',
        copied && '[&_svg]:text-add hover:[&_svg]:text-add',
        copied && quiet && 'text-add hover:text-add',
        className,
      )}
      onClick={copy}
    >
      {/* rollLabel's stage: the words that were roll out of it. A flex box, not inline-block: no baseline gap under the words, so they center with the icon */}
      <span className='relative flex min-w-0'>
        <span
          ref={label}
          data-part='copy-cmd-text'
          className={clsx(
            'block select-text',
            lines ? 'min-w-0 wrap-anywhere whitespace-pre-wrap' : 'overflow-hidden text-ellipsis whitespace-nowrap',
          )}
        >
          {copied && quiet ? 'Copied' : (shown ?? command)}
        </span>
      </span>
      <Icon size={block ? 14 : 12} className={clsx(lines && 'mt-1')} />
    </button>
  );
}

interface CopiedLabelProps {
  /** Just copied: "Copied" rolls in over the label, and back out when it turns false */
  copied: boolean;
  /** The label's icon size: the tick's, and the gap between icon and words (an xs button's, under 13, is the smaller) */
  size: number;
  /** The label: an icon and its words */
  children: ReactNode;
}

/**
 * A copy Button's label (one of the page's own, where CopyCommand's box doesn't fit: a primary button, a ghost
 * one): "Copied" rolls in over it once it copied, as a quiet CopyCommand's words do, and the label rolls back after.
 * The label stays laid out, hidden, so the button keeps its width and nothing beside it moves; "Copied" is in the
 * page only while it shows.
 */
export function CopiedLabel({ copied, size, children }: CopiedLabelProps) {
  const gap = size < 13 ? 'gap-1' : 'gap-2';
  const label = useRef<HTMLSpanElement>(null);
  const done = useRef<HTMLSpanElement>(null);
  const was = useRef(copied);
  useLayoutEffect(() => {
    if (was.current === copied) return;
    was.current = copied;
    if (copied) rollSwap(label.current, done.current, 'up');
    else rollSwap(done.current, label.current, 'down');
  }, [copied]);
  return (
    <span data-part='copied-label' data-copied={copied || undefined} className='relative inline-flex'>
      <span ref={label} aria-hidden={copied} className={clsx('inline-flex items-center', gap, copied && 'invisible')}>
        {children}
      </span>
      {copied && (
        <span ref={done} className={clsx('absolute inset-0 inline-flex items-center justify-center', gap)}>
          <Check size={size} /> Copied
        </span>
      )}
    </span>
  );
}
