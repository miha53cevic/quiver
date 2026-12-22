// A drag handle on a panel's edge. The width is set on the panel as the pointer moves (no re-render per
// move), and handed to the page when the pointer is let go. It's a focusable separator too: ← and → move
// the edge, Home and End take it to the limits, a double-click puts the first width back.
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { cssPx } from './zoom.ts';

/** An arrow key moves the edge this far (CSS px) */
const KEY_STEP = 20;

interface ResizerProps {
  id: string;
  label: string;
  /** The id of the panel the drag resizes */
  panelId: string;
  /** Where the panel is: before the handle (a sidebar on the left) or after it (a rail on the right) */
  panel: 'before' | 'after';
  /** The panel's width now; 0 or none: it's at its stylesheet's width, so the keys measure it */
  width?: number;
  /** The widths the keys stay within; the drag stays within them through `widthAt` */
  limits: { min: number; max: number };
  /** The width a double-click puts back (0: the stylesheet's) */
  initial: number;
  /** The panel's width for the pointer's position */
  widthAt: (event: PointerEvent, panel: HTMLElement) => number;
  /** A width asked for: the drag's end, a key, or a double-click (`initial`) */
  onResize: (width: number) => void;
  /** Not drawn: its panel is away */
  hidden?: boolean;
}

export function Resizer({
  id,
  label,
  panelId,
  panel,
  width,
  limits,
  initial,
  widthAt,
  onResize,
  hidden,
}: ResizerProps) {
  const startDrag = (down: ReactPointerEvent<HTMLDivElement>) => {
    const element = document.getElementById(panelId);
    if (!element) return;
    down.preventDefault();
    const handle = down.currentTarget;
    handle.setPointerCapture(down.pointerId);
    handle.dataset.dragging = '';
    document.body.style.userSelect = 'none';
    const move = (event: PointerEvent) => {
      element.style.width = widthAt(event, element) + 'px';
    };
    const up = () => {
      delete handle.dataset.dragging;
      document.body.style.userSelect = '';
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      // a click without a drag set no width: there's nothing to keep
      const next = parseInt(element.style.width, 10);
      if (next) onResize(next);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const element = document.getElementById(panelId);
    const now = width || (element ? Math.round(cssPx(element.getBoundingClientRect().width)) : limits.min);
    // the edge moves with the arrow: toward the panel narrows it
    const step = panel === 'before' ? KEY_STEP : -KEY_STEP;
    const to = { ArrowRight: now + step, ArrowLeft: now - step, Home: limits.max, End: limits.min }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    // the page's own keys don't see it
    event.stopPropagation();
    onResize(Math.min(limits.max, Math.max(limits.min, to)));
  };

  return (
    <div
      // the line is 1px; its 4px either side are a wider grip laid over the panels (-mx-1), not a gap between them
      className='relative z-(--z-sticky) -mx-1 w-[9px] flex-none cursor-col-resize bg-line bg-clip-content px-1 outline-none [transition:background-color_var(--motion)] hover:bg-accent focus-visible:bg-accent data-dragging:bg-accent'
      id={id}
      data-part='resizer'
      role='separator'
      tabIndex={0}
      aria-orientation='vertical'
      aria-label={label}
      aria-valuenow={width || undefined}
      aria-valuemin={limits.min}
      aria-valuemax={limits.max}
      style={hidden ? { display: 'none' } : undefined}
      onPointerDown={startDrag}
      onKeyDown={onKeyDown}
      onDoubleClick={() => onResize(initial)}
    />
  );
}
