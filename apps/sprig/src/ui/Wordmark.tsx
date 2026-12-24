// sprig's own marks, drawn from its logo (shared/logo.ts): the bar's wordmark and the app icon. The name itself
// is @quiver/ui's Brand.
import { Brand } from '@quiver/ui/Brand.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { LOGO } from '../shared/logo.ts';

/** The bar's wordmark: the leaf drawn in the theme's text and accent, then the name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span data-part='wordmark' className={cn('inline-flex flex-none items-center gap-2', className)}>
      <svg
        width={20}
        height={20}
        viewBox='0 0 64 64'
        fill='none'
        strokeWidth={7}
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden
      >
        <path d={LOGO.stem} stroke='var(--foreground)' />
        <path d={LOGO.leaf} stroke='var(--primary)' />
      </svg>
      <Brand name='sprig' />
    </span>
  );
}

/** The app icon (src/icons/icon.svg), cropped to its square: the file's margin is for macOS's Dock. */
export function AppIcon({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox='98 98 828 828' aria-hidden>
      <rect
        x='100'
        y='100'
        width='824'
        height='824'
        rx='184'
        fill={LOGO.paper}
        stroke='#1d1b18'
        strokeOpacity='.08'
        strokeWidth='4'
      />
      <g transform={LOGO.transform} fill='none' strokeWidth='7' strokeLinecap='round' strokeLinejoin='round'>
        <path d={LOGO.stem} stroke={LOGO.ink} />
        <path d={LOGO.leaf} stroke={LOGO.accent} />
      </g>
    </svg>
  );
}
