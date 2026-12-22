// The Graph column's edge dragged with the pointer (the panes' edges are @quiver/ui's Resizer).

import type { PointerEvent as ReactPointerEvent } from 'react';

/** Follows the pointer until it's let go: `onMove` gets how far it has moved (px) since it went down. */
export function dragEdge(event: ReactPointerEvent<HTMLElement>, onMove: (moved: number) => void): void {
  const start = event.clientX;
  const el = event.currentTarget;
  el.setPointerCapture(event.pointerId);
  el.dataset.dragging = '';
  const move = (moved: PointerEvent) => onMove(moved.clientX - start);
  const up = () => {
    delete el.dataset.dragging;
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
}
