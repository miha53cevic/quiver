// A card about what is under the pointer, next to it: what a name in the code is (TypeScript's hover). Base UI's
// PreviewCard in shadcn's HoverCard look, open for as long as it's mounted: its owner decides when, from where the
// pointer rests, so it has no trigger of its own and sits against a spot (`anchor`) instead, which shadcn's
// HoverCardContent can't pass to its positioner. It takes no focus. Keyed by its anchor: a new anchor is a new card.
// Each child is a section, ruled off from the next (the declaration, then its doc).

import type { HTMLAttributes, ReactNode } from 'react';
import { PreviewCard } from '@base-ui/react/preview-card';
import { cn } from './cn.ts';

/** What the card sits against, in screen px as getBoundingClientRect gives them */
export interface HoverAnchor {
  left: number;
  top: number;
  bottom: number;
}

interface HoverCardProps extends HTMLAttributes<HTMLDivElement> {
  anchor: HoverAnchor;
  children: ReactNode;
}

export function HoverCard({ anchor, className, children, ...props }: HoverCardProps) {
  const { left, top, bottom } = anchor;
  // as Floating UI reads a spot: a rectangle with no width
  const spot = { getBoundingClientRect: () => DOMRect.fromRect({ x: left, y: top, width: 0, height: bottom - top }) };
  return (
    <PreviewCard.Root open>
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          anchor={spot}
          side='bottom'
          align='start'
          sideOffset={4}
          collisionPadding={8}
          className='isolate z-50'
        >
          <PreviewCard.Popup
            data-part='hover-card'
            {...props}
            className={cn(
              // shadcn's hover-card-content, but its width and padding: each section pads itself
              'flex max-h-[min(360px,calc(var(--available-height)-16px))] max-w-[min(600px,calc(var(--screen-w)-16px))] origin-(--transform-origin) flex-col divide-y divide-border overflow-auto rounded-lg bg-popover text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 *:px-3 *:py-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
              className,
            )}
          >
            {children}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
