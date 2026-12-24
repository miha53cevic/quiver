import type { CSSProperties, ReactNode } from 'react';
import { cn } from './cn.ts';

const RADIUS = 17;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProgressRingProps {
  done: number;
  total: number;
  /** What is counted: "files viewed" */
  label: string;
  /** A line under the label */
  children?: ReactNode;
  /** The filled arc's color, a CSS color: the add color unless given ("var(--primary)") */
  tone?: string;
  /** Its room around it, where it sits (a sidebar's padding) */
  className?: string;
}

/** How far something got: a ring and "3 of 7", and what is counted. */
export function ProgressRing({ done, total, label, children, tone = 'var(--add)', className }: ProgressRingProps) {
  const filled = total > 0 ? (CIRCUMFERENCE * done) / total : 0;
  return (
    <div className={cn('flex items-center gap-3', className)} style={{ '--tone': tone } as CSSProperties}>
      <svg className='size-[40px] flex-none -rotate-90' viewBox='0 0 42 42' aria-hidden>
        <circle className='fill-none stroke-input stroke-4' cx='21' cy='21' r={RADIUS} />
        <circle
          className='fill-none stroke-tone stroke-4 [stroke-linecap:round] [transition:stroke-dasharray_var(--motion-slow)]'
          cx='21'
          cy='21'
          r={RADIUS}
          strokeDasharray={filled + ' ' + CIRCUMFERENCE}
        />
      </svg>
      <div data-part='progress' className='flex min-w-0 flex-col text-xs leading-[1.35] text-muted-foreground'>
        <b data-part='progress-count' className='text-base text-foreground'>
          {done} of {total}
        </b>
        <span>{label}</span>
        {children}
      </div>
    </div>
  );
}
