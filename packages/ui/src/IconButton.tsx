import type { ButtonHTMLAttributes } from 'react';
import { cn } from './cn.ts';
import { Button as ShadcnButton } from './shadcn/button.tsx';
import { Spinner } from './Spinner.tsx';
import { tipAttrs } from './Tip.tsx';

/** quiver's sizes, as shadcn's icon sizes */
const SIZES = { lg: 'icon-lg', md: 'icon', sm: 'icon-sm', xs: 'icon-xs' } as const;

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** What it does: its accessible name, and its tooltip unless `tip` is false */
  label: string;
  /** false: the icon says it (✕, a trash can), so the tooltip shows only the key, or nothing without one */
  tip?: boolean;
  /** Its key, which the tooltip teaches */
  shortcut?: string;
  /** Which edge the tooltip lines up with: end (the default), start for a control on the left */
  tipSide?: 'start' | 'end';
  /** A control height: md a control of its own · sm beside a small Button or Field · xs inside another control (a tab's close, a field's clear) */
  size?: keyof typeof SIZES;
  /** Its action is on its way: a spinner in place of the icon, and no second click until it's done */
  busy?: boolean;
}

/**
 * A button that is only an icon, on shadcn's ghost icon Button: a tooltip says what it does (unless the icon does),
 * and its key when it has one.
 */
export function IconButton({
  label,
  tip = true,
  shortcut,
  tipSide = 'end',
  size = 'md',
  busy = false,
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <ShadcnButton
      data-part='icon-btn'
      {...tipAttrs(tip && label, { shortcut, side: tipSide })}
      {...props}
      variant='ghost'
      size={SIZES[size]}
      data-size={size}
      disabled={props.disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        'relative flex-none text-muted-foreground aria-busy:opacity-100 aria-pressed:bg-muted aria-pressed:hover:bg-muted aria-pressed:text-foreground',
        className,
      )}
      aria-label={label}
    >
      {busy ? <Spinner size={14} /> : children}
    </ShadcnButton>
  );
}
