import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import clsx from 'clsx';
import { Check, Copy } from 'lucide-react';
import { cn } from './cn.ts';
import { rollLabel } from './motion.ts';
import { tipAttrs } from './Tip.tsx';

// the hover tint over its own surface, as ui/Button's: the selected look is for what's picked
const COPY_COMMAND =
  'max-w-full cursor-pointer items-center rounded-sm border text-text [transition:background_var(--motion),border-color_var(--motion)] [&_svg]:flex-none [&_svg]:text-muted hover:[&_svg]:text-accent';
const INLINE =
  'inline-flex gap-1 border-line-strong bg-surface-2 pr-1 pl-2 align-baseline font-mono text-sm/[1.6] hover:[background:linear-gradient(var(--hover-bg),var(--hover-bg)),var(--surface-2)]';
// no box until the pointer: a value in a row or a line of facts (a sha), in its place's type and color
const QUIET =
  'inline-flex gap-1 border-transparent px-1 -mx-1 font-mono text-xs text-inherit hover:bg-hover-bg hover:text-text';
// its own row
const BLOCK =
  'my-3 flex w-full justify-between gap-2 border-line bg-surface px-3 py-2 font-mono text-md/[1.6] hover:[background:linear-gradient(var(--hover-bg),var(--hover-bg)),var(--surface)]';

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
