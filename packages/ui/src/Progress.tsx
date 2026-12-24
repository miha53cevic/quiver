import type { CSSProperties } from 'react';
import { Progress as ProgressPrimitive } from '@base-ui/react/progress';
import { cn } from './cn.ts';
import { ProgressIndicator, ProgressTrack } from './shadcn/progress.tsx';

interface ProgressProps {
  value: number;
  /** What `value` counts up to */
  max?: number;
  /** The fill's color: a signal's (`var(--add)` for what's viewed). The theme's accent by default */
  tone?: string;
  /** What it measures: its accessible name */
  label: string;
  className?: string;
  /** Data attributes, for the page's own use */
  [data: `data-${string}`]: string | undefined;
}

/**
 * How far something has got, as a line: shadcn's track and fill on Base UI's Progress (a progressbar with its
 * value). shadcn's own Progress draws its fill in the accent only, so this builds on its parts to take a tone. The
 * fill moves on --motion-move. A count in a circle is ui/ProgressRing.
 */
export function Progress({ value, max = 100, tone, label, className, ...data }: ProgressProps) {
  return (
    <ProgressPrimitive.Root
      data-part='progress-bar'
      {...data}
      value={value}
      max={max}
      aria-label={label}
      className={cn('flex w-full', className)}
      style={{ '--tone': tone ?? 'var(--primary)' } as CSSProperties}
    >
      <ProgressTrack>
        <ProgressIndicator className='bg-tone [transition:width_var(--motion-move)]' />
      </ProgressTrack>
    </ProgressPrimitive.Root>
  );
}
