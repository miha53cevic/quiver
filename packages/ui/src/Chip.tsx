import type { CSSProperties, ReactNode } from 'react';
import { cn } from './cn.ts';

interface ChipProps {
  id?: string;
  /** Its dot's color, and its tint when on. Without one: no dot, and the selected look when on (search's word and case). */
  color?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}

/** A small toggle, with a colored dot for the fold categories. */
export function Chip({ id, color, checked, onChange, children, className }: ChipProps) {
  return (
    <label
      data-part='chip'
      className={cn(
        // Tag's pill, so a chip and a pressed Tag read as the same kind of toggle: on, the selected look, or its color's tint
        'relative inline-flex h-6 flex-none cursor-pointer items-center gap-1 rounded-full border border-input px-2 text-xs whitespace-nowrap text-muted-foreground select-none motion-colors not-has-checked:hover:bg-accent hover:text-foreground has-checked:text-foreground has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
        color
          ? 'has-checked:border-tone-line has-checked:bg-tone-tint'
          : 'has-checked:bg-muted has-checked:text-foreground',
        className,
      )}
      style={color ? ({ '--tone': color } as CSSProperties) : undefined}
    >
      <input
        id={id}
        className='pointer-events-none absolute opacity-0'
        type='checkbox'
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {color && <span className='dot [--dot:var(--tone)]' />}
      {children}
    </label>
  );
}
