import type { ButtonHTMLAttributes } from 'react';
import { cn } from './cn.ts';
import { Button as ShadcnButton } from './shadcn/button.tsx';
import { Spinner } from './Spinner.tsx';
import { tipAttrs } from './Tip.tsx';

/** quiver's variant names, as shadcn's */
const VARIANTS = {
  default: 'outline',
  ghost: 'ghost',
  primary: 'default',
  danger: 'destructive',
} as const;

const SIZES = { lg: 'lg', md: 'default', sm: 'sm', xs: 'xs' } as const;

// on (a verdict given, a mode): shadcn's pressed toggle, still on under the pointer (dark ghost's hover, bg-muted/50,
// comes later in the sheet and would fade it). A key on a primary button: its own colors would vanish into it
const PRESSED = 'aria-pressed:bg-muted aria-pressed:hover:bg-muted aria-pressed:text-foreground';
const ON_PRIMARY = '[&_kbd]:bg-primary-foreground/15 [&_kbd]:text-primary-foreground';
// busy looks like the button at work, not a disabled one; the spinner takes its icon's place
const BUSY = 'aria-busy:opacity-100 aria-busy:[&>svg:not(.animate-spin)]:hidden';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** default: outlined · ghost: no border, a fill under the pointer · primary: the accent · danger: deletes something */
  variant?: keyof typeof VARIANTS;
  /** md: the usual · lg: a screen's main action · sm: a smaller one · xs: inside a card's row (a note's actions, a verdict) */
  size?: keyof typeof SIZES;
  /** Its key: the button gets a tooltip that teaches it */
  shortcut?: string;
  /** What the tooltip says before the key, when the label alone doesn't */
  tip?: string;
  /** Which edge the tooltip lines up with: end (the default), start for a control on the left */
  tipSide?: 'start' | 'end';
  /** Its action is on its way: a spinner in place of its icon, and no second click until it's done */
  busy?: boolean;
}

/** A button with a label (and maybe an icon before it), on shadcn's Button. Icon-only buttons are IconButton. */
export function Button({
  variant = 'default',
  size = 'md',
  shortcut,
  tip,
  tipSide = 'end',
  busy = false,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <ShadcnButton
      data-part='btn'
      {...(shortcut && tipAttrs(tip, { shortcut, side: tipSide }))}
      {...props}
      variant={VARIANTS[variant]}
      size={SIZES[size]}
      data-variant={variant}
      data-size={size}
      disabled={props.disabled || busy}
      aria-busy={busy || undefined}
      className={cn('relative flex-none', PRESSED, variant === 'primary' && ON_PRIMARY, BUSY, className)}
    >
      {busy && <Spinner size={14} />}
      {children}
    </ShadcnButton>
  );
}
