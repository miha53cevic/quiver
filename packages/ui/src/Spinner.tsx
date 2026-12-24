import { Spinner as Turning } from './shadcn/spinner.tsx';

interface SpinnerProps {
  /** In px */
  size?: number;
  className?: string;
}

/**
 * Work going on that isn't the page's to show (a status, an agent writing), on shadcn's Spinner: it turns, even
 * with less motion. What's on its way to the page is a ui/Skeleton instead. Hidden from a screen reader: what it
 * waits on says so in words beside it.
 */
export function Spinner({ size = 13, className }: SpinnerProps) {
  return (
    <Turning
      data-part='spinner'
      role={undefined}
      aria-label={undefined}
      aria-hidden='true'
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
