// The page's one tooltip: shadcn's Tooltip (Base UI's), shown for any element with a `data-tip` (tipAttrs in Tip.tsx)
// on hover and on keyboard focus, after DELAY. One listener on the document rather than a Trigger around each element,
// so it works on what React doesn't draw too (an answer's HTML): Base UI places it against the element (its anchor)
// and plays it in and out, and this module says when it's open. It takes no focus. `data-tip-cut` shows it only while
// the element's text is cut off. A key's tip isn't shown on a disabled control: its key does nothing then.

import { Tooltip } from '@base-ui/react/tooltip';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { Tip } from './Tip.tsx';

/** ms the pointer rests before the tip shows */
const DELAY = 350;
/** Moving from one tip to the next within this long shows the next at once, as a menu bar does */
const WARM_MS = 300;

// resources of the page, not state: the React root, the element shown for, and the timers
let root: Root | null = null;
let target: Element | null = null;
let open = false;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let hiddenAt = 0;

/** Each page's entry calls it once, as it does motionReady(). */
export function installTooltips() {
  if (root) return;
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  draw();

  document.addEventListener('pointerover', (event) => over(event.target), true);
  document.addEventListener('focusin', (event) => {
    if (event.target instanceof Element && event.target.matches(':focus-visible')) over(event.target, true);
  });
  document.addEventListener('pointerout', (event) => {
    if (target && !(event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) hide();
  });
  document.addEventListener('focusout', () => hide());
  document.addEventListener('pointerdown', () => hide(), true);
  document.addEventListener('scroll', () => hide(), true);
  document.addEventListener('keydown', (event) => event.key === 'Escape' && hide());
  window.addEventListener('blur', () => hide());
}

function over(from: EventTarget | null, now = false) {
  const element = from instanceof Element ? from.closest('[data-tip]') : null;
  if (element === target) return;
  hide();
  if (!element || !hasTip(element)) return;
  target = element;
  if (now || Date.now() - hiddenAt < WARM_MS) show(element);
  else showTimer = setTimeout(() => show(element), DELAY);
}

function hasTip(element: Element): boolean {
  if (element.hasAttribute('data-tip-key') && element.matches(':disabled, [aria-disabled="true"]')) return false;
  if (!element.getAttribute('data-tip') && !element.getAttribute('data-tip-key')) return false;
  return !element.hasAttribute('data-tip-cut') || isCut(element);
}

/** Its text, or a child's, is wider than the box that shows it */
function isCut(element: Element): boolean {
  return [element, ...element.querySelectorAll('*')].some((part) => part.scrollWidth > part.clientWidth + 1);
}

function show(element: Element) {
  if (!element.isConnected) return;
  open = true;
  draw();
  element.setAttribute('aria-describedby', 'quiver-tooltip');
}

function hide() {
  clearTimeout(showTimer);
  if (target && open) {
    hiddenAt = Date.now();
    target.removeAttribute('aria-describedby');
  }
  target = null;
  if (!open) return;
  open = false;
  draw();
}

// at once, so what the page does next (a test, a measurement) sees it
function draw() {
  flushSync(() => root?.render(<PageTip target={target} open={open} />));
}

function PageTip({ target, open }: { target: Element | null; open: boolean }) {
  const label = target?.getAttribute('data-tip') || undefined;
  const shortcut = target?.getAttribute('data-tip-key') || undefined;
  return (
    <Tooltip.Root open={open}>
      <Tooltip.Portal>
        <Tooltip.Positioner
          anchor={target}
          side='top'
          align={target?.getAttribute('data-tip-side') === 'end' ? 'end' : 'center'}
          sideOffset={6}
          collisionPadding={8}
          className='isolate z-50'
        >
          {/* shadcn's tooltip-content, wider for a path */}
          <Tooltip.Popup
            id='quiver-tooltip'
            role='tooltip'
            data-part='tooltip'
            className='pointer-events-none z-50 inline-flex w-fit max-w-[min(480px,calc(var(--screen-w)-16px))] origin-(--transform-origin) items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 font-sans text-xs/[1.3] font-normal text-background [overflow-wrap:anywhere] has-data-[slot=kbd]:pr-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95'
          >
            <Tip label={label} shortcut={shortcut} />
            <Tooltip.Arrow className='z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-xs bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=top]:-bottom-2.5' />
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
