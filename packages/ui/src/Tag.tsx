import type { CSSProperties, ReactNode, Ref } from 'react';
import { cn } from './cn.ts';
import { Badge } from './shadcn/badge.tsx';

// over shadcn's outline Badge: a control's small height, quieter text, and a name cut off rather than pushing out
const TAG =
  'h-6 max-w-full flex-none justify-start rounded-full border-input font-normal text-ellipsis text-muted-foreground motion-colors';
// with a tone: its color on the border and under it
const TONED = 'border-tone-line bg-tone-tint text-foreground';
const BUTTON =
  'cursor-pointer hover:bg-accent hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground';
// on, with a tone: its color stronger
const TONED_BUTTON =
  'hover:border-[color-mix(in_oklab,var(--tone)_var(--tint-line-strong),var(--border))] hover:bg-tone-tint aria-pressed:border-tone-line-strong aria-pressed:bg-tone-tint-strong';

interface TagProps {
  children: ReactNode;
  /** Its tone: the border and a tint (a signal's, the question's). Without one: neutral. */
  color?: string;
  /** A dot before it, in this color (what a status or a step is) */
  dot?: string;
  /** Before it, at 11px: a branch, a signal */
  icon?: ReactNode;
  /** The code's font: a path, a unit's name */
  mono?: boolean;
  /** A tag that does something: then it's a button */
  onClick?: () => void;
  /** A button tag that's on (a filter, the picked unit): the selected look, or its tone's */
  pressed?: boolean;
  id?: string;
  className?: string;
  /** Its element, a `<button>` or a `<span>` (a page's own motion on it) */
  ref?: Ref<HTMLElement>;
  /** Data attributes, for the page's own use (`data-sig`) */
  [data: `data-${string}`]: string | undefined;
}

/**
 * A short label in a pill, on shadcn's Badge: a branch, a file's kind, what a question is about. With `onClick`
 * it's a button (a filter, a unit to open). A toggle in a form or a fold category is ui/Chip.
 */
export function Tag({ children, color, dot, icon, mono, onClick, pressed, id, className, ref, ...data }: TagProps) {
  const classes = cn(
    TAG,
    color && TONED,
    mono && 'font-mono',
    onClick && BUTTON,
    onClick && color && TONED_BUTTON,
    className,
  );
  const style = color ? ({ '--tone': color } as CSSProperties) : undefined;
  const hook = { 'data-part': 'tag', 'data-toned': color ? '' : undefined };
  const inner = (
    <>
      {dot && <span className='dot' style={{ '--dot': dot } as CSSProperties} />}
      {icon && (
        <span data-part='tag-icon' className={cn('inline-flex flex-none', color && 'text-tone')}>
          {icon}
        </span>
      )}
      {children}
    </>
  );
  const element = !onClick ? <span /> : <button type='button' aria-pressed={pressed} onClick={onClick} />;
  return (
    <Badge
      variant='outline'
      render={element}
      {...hook}
      {...data}
      ref={ref as Ref<HTMLSpanElement>}
      id={id}
      className={classes}
      style={style}
    >
      {inner}
    </Badge>
  );
}
