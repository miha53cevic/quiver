// Motion that only script can start: an element that just mounted (not one shown again after
// display: none), a panel the reader just opened, a mark they just made, a theme switch. CSS does
// the rest (transitions, @starting-style). Nothing here runs before the page has settled, with less
// motion asked for, or where the browser can't animate (the page tests' happy-dom).
// `MOTION`, `motionAllowed`, `animate` and `leave` are building blocks for an app's own motion (floorplan's dock).

import { cssPx } from './zoom.ts';

/** The tokens' numbers (tokens.css: --motion-enter, --motion-exit, --motion-move, --ease-out, --ease-in). */
export const MOTION = {
  enter: 180,
  exit: 110,
  move: 220,
  easeOut: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

/** The class on <html> once the page has settled: CSS's entrances wait for it too. */
const READY_CLASS = 'motion';

/**
 * The page has drawn what it opened with: from the next frames on, what appears may animate.
 * What the page arrives with never does.
 */
export function motionReady(): void {
  const root = document.documentElement;
  if (root.classList.contains(READY_CLASS)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add(READY_CLASS)));
}

/** Whether motion may play now: the page has settled and less motion isn't asked for. */
export function motionAllowed(): boolean {
  if (!document.documentElement.classList.contains(READY_CLASS)) return false;
  return typeof matchMedia !== 'function' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Plays `keyframes` on `element` when motion is allowed; null when nothing plays. */
export function animate(
  element: Element | null,
  keyframes: Keyframe[],
  duration: number,
  easing: string = MOTION.easeOut,
  delay = 0,
) {
  if (!(element instanceof HTMLElement || element instanceof SVGElement)) return null;
  if (typeof element.animate !== 'function' || !motionAllowed()) return null;
  // a delayed entrance holds its first frame while it waits, or it would show, then vanish, then rise
  return element.animate(keyframes, { duration, easing, delay, fill: delay ? 'backwards' : 'none' });
}

/** How far apart a list's items start, and after how many they all start together */
const STAGGER = { step: 35, cap: 8 } as const;

/** A ref callback: what just mounted rises into place (a message, a status). */
export function riseIn(element: Element | null): void {
  animate(
    element,
    [
      { opacity: 0, translate: '0 6px' },
      { opacity: 1, translate: '0 0' },
    ],
    MOTION.enter,
  );
}

/** What just opened rises into place one after another, each a beat behind the one above (a flow's cards). */
export function riseInEach(elements: Iterable<Element>): void {
  [...elements].forEach((element, index) =>
    animate(
      element,
      [
        { opacity: 0, translate: '0 6px', scale: '0.98' },
        { opacity: 1, translate: '0 0', scale: '1' },
      ],
      MOTION.move,
      MOTION.easeOut,
      Math.min(index, STAGGER.cap) * STAGGER.step,
    ),
  );
}

/** Where keyed elements stand now, and how each looked: what `flip` moves them from. */
export interface Places {
  rects: Map<string, DOMRect>;
  html: Map<string, string>;
}

/** Where each element stands now, by its key: taken before a change moves them. */
export function places(elements: Iterable<HTMLElement>, key: (element: HTMLElement) => string | undefined): Places {
  const found: Places = { rects: new Map(), html: new Map() };
  for (const element of elements) {
    const id = key(element);
    if (id === undefined) continue;
    found.rects.set(id, element.getBoundingClientRect());
    found.html.set(id, element.outerHTML);
  }
  return found;
}

/**
 * After a change: each element slides from where it stood (`before`) to where it stands now, so a
 * list closes its gaps instead of jumping. One that left drops away from its old place, drawn in
 * `ghosts`: an element of its own the page leaves empty, positioned, over the list.
 */
export function flip(
  elements: Iterable<HTMLElement>,
  key: (element: HTMLElement) => string | undefined,
  before: Places,
  ghosts: HTMLElement | null,
): void {
  if (!motionAllowed()) return;
  const now = new Set<string>();
  for (const element of elements) {
    const id = key(element);
    const was = id === undefined ? undefined : before.rects.get(id);
    if (id === undefined || !was) continue;
    now.add(id);
    const shift = cssPx(was.top - element.getBoundingClientRect().top);
    if (Math.abs(shift) > 1) animate(element, [{ translate: `0 ${shift}px` }, { translate: '0 0' }], MOTION.move);
  }
  if (!ghosts) return;
  const origin = ghosts.getBoundingClientRect();
  for (const [id, rect] of before.rects) {
    if (now.has(id)) continue;
    const holder = document.createElement('div');
    holder.innerHTML = before.html.get(id) ?? '';
    const ghost = holder.firstElementChild;
    if (!(ghost instanceof HTMLElement)) continue;
    // a copy to look at only: nothing finds it, focuses it or reads it out as the real one
    for (const copy of [ghost, ...ghost.querySelectorAll('[id], [data-part]')]) {
      copy.removeAttribute('id');
      copy.removeAttribute('data-part');
    }
    ghost.inert = true;
    Object.assign(ghost.style, {
      position: 'absolute',
      left: cssPx(rect.left - origin.left) + 'px',
      top: cssPx(rect.top - origin.top) + 'px',
      width: cssPx(rect.width) + 'px',
      margin: '0',
      pointerEvents: 'none',
    });
    ghosts.appendChild(ghost);
    const drop = animate(
      ghost,
      [
        { opacity: 1, translate: '0 0', scale: '1' },
        { opacity: 0, translate: '0 24px', scale: '0.96' },
      ],
      MOTION.move,
      MOTION.easeIn,
    );
    const gone = () => ghost.remove();
    if (!drop) gone();
    else void drop.finished.then(gone, gone);
  }
}

/** A ref callback: what just mounted fades in where it stands (an answer, a screen); null when nothing plays. */
export function fadeIn(element: Element | null): Animation | null {
  return animate(element, [{ opacity: 0 }, { opacity: 1 }], MOTION.move);
}

/** A ref callback: a tab that just opened widens into its place, so the ones beside it move over. */
export function widenIn(element: Element | null): void {
  if (!(element instanceof HTMLElement)) return;
  const width = element.offsetWidth;
  if (!width) return;
  const animation = animate(
    element,
    [
      { maxWidth: '0px', opacity: 0 },
      { maxWidth: width + 'px', opacity: 1 },
    ],
    MOTION.enter,
  );
  if (!animation) return;
  element.style.overflow = 'hidden';
  const done = () => (element.style.overflow = '');
  void animation.finished.then(done, done);
}

/** A closed box's height, and the margins and padding that would otherwise go or come in one jump at the end */
const SHUT = { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' };

/** The same as `element` has them now */
function openBox(element: HTMLElement) {
  const { marginTop, marginBottom, paddingTop, paddingBottom } = getComputedStyle(element);
  return { height: element.offsetHeight + 'px', marginTop, marginBottom, paddingTop, paddingBottom };
}

/** What the reader just opened grows from nothing to its height, under what opened it (a folder's files). */
export function growOpen(element: Element | null): void {
  if (!(element instanceof HTMLElement)) return;
  if (!element.offsetHeight) return;
  const animation = animate(
    element,
    [
      { ...SHUT, opacity: 0 },
      { ...openBox(element), opacity: 1 },
    ],
    MOTION.move,
  );
  if (!animation) return;
  element.style.overflow = 'hidden';
  const done = () => (element.style.overflow = '');
  void animation.finished.then(done, done);
}

/**
 * A panel that was just shown slides in from its edge of the page, and what is beside it makes room. The animation,
 * or null when nothing plays: sprig holds its graph's messages still while it runs.
 */
export function slideIn(element: Element | null, edge: 'left' | 'right'): Animation | null {
  if (!(element instanceof HTMLElement) || !element.offsetWidth) return null;
  const margin = edge === 'left' ? 'marginLeft' : 'marginRight';
  return animate(element, [{ [margin]: -element.offsetWidth + 'px' }, { [margin]: '0px' }], MOTION.move);
}

// What leaves plays out first, and the change that takes it away runs after: React removes or hides
// an element in the same frame its state changes, which leaves nothing to animate. With no motion the
// change runs at once, so the page tests see the end state.

/** The exits still playing, and the change each runs at its end. */
interface Exit {
  animation: Animation;
  then: () => void;
  hold: boolean;
  /** What plays out with it, held at its last frame (growClosed's items): called off with it */
  along: Animation[];
}
const leaving = new WeakMap<Element, Exit>();

/**
 * Plays `keyframes` out on `element` (over `duration` ms), then runs `then`. Called again while it plays, `then`
 * runs at once (a second Esc doesn't wait). With `hold`, the last frame stays until the element is gone: for a
 * change that lands later (a desktop strip hears its tabs from the main process). The animation, or null when
 * nothing played and `then` has run.
 */
export function leave(
  element: Element | null,
  keyframes: Keyframe[],
  then: () => void,
  { hold = false, along = () => [], duration = MOTION.exit }: Leave = {},
): Animation | null {
  const running = element && leaving.get(element);
  if (running) {
    finish(element, running);
    return null;
  }
  const animation = animate(element, keyframes, duration, MOTION.easeIn);
  if (!element || !animation) {
    then();
    return null;
  }
  const exit = { animation, then, hold, along: along() };
  leaving.set(element, exit);
  if (hold) animation.effect?.updateTiming({ fill: 'forwards' });
  if (element instanceof HTMLElement) element.style.pointerEvents = 'none';
  void animation.finished.then(
    () => finish(element, exit),
    () => {},
  );
  return animation;
}

interface Leave {
  /** The last frame stays until the element is gone */
  hold?: boolean;
  /** What plays out with it, held at its last frame (growClosed's items): called off with it */
  along?: () => Animation[];
  duration?: number;
}

function finish(element: Element, exit: Exit): void {
  if (leaving.get(element) !== exit) return;
  leaving.delete(element);
  exit.then();
  if (element instanceof HTMLElement) element.style.pointerEvents = '';
  for (const item of exit.along) item.cancel();
  if (!exit.hold) return exit.animation.cancel();
  // held, and the element is still there a while after its change: it wasn't taken out after all
  setTimeout(() => element.isConnected && exit.animation.cancel(), 1000);
}

/** An exit still playing on `element` is called off, and it stays where it was. True when there was one. */
export function stay(element: Element | null): boolean {
  const running = element && leaving.get(element);
  if (!element || !running) return false;
  leaving.delete(element);
  running.animation.cancel();
  for (const item of running.along) item.cancel();
  if (element instanceof HTMLElement) element.style.pointerEvents = '';
  return true;
}

/**
 * `slideIn` played back: a panel slides out past its edge, and what is beside it takes the room, then `then` hides
 * it. The animation, or null when nothing played.
 */
export function slideOut(element: Element | null, edge: 'left' | 'right', then: () => void): Animation | null {
  if (!(element instanceof HTMLElement) || !element.offsetWidth) {
    then();
    return null;
  }
  const margin = edge === 'left' ? 'marginLeft' : 'marginRight';
  return leave(element, [{ [margin]: '0px' }, { [margin]: -element.offsetWidth + 'px' }], then);
}

/**
 * `growOpen` played back: what the reader closes shrinks to nothing under what closed it, then `then`
 * takes it out. With `each`, those items sink out last first while it shrinks (`riseInEach` played back).
 */
export function growClosed(element: Element | null, then: () => void, each: Iterable<Element> = []): void {
  if (!(element instanceof HTMLElement) || !element.offsetWidth) return then();
  leave(
    element,
    [
      { ...openBox(element), opacity: 1, overflow: 'hidden' },
      { ...SHUT, opacity: 0, overflow: 'hidden' },
    ],
    then,
    {
      // held at their last frame until the change takes them out, or `stay` calls them off
      along: () =>
        [...each].reverse().flatMap((item, index) => {
          const sink = animate(
            item,
            [
              { opacity: 1, translate: '0 0', scale: '1' },
              { opacity: 0, translate: '0 6px', scale: '0.98' },
            ],
            MOTION.exit,
            MOTION.easeIn,
            Math.min(index, STAGGER.cap) * (STAGGER.step / 2),
          );
          sink?.effect?.updateTiming({ fill: 'both' });
          return sink ? [sink] : [];
        }),
    },
  );
}

/**
 * `widenIn` played back: a tab that closes narrows out of its place, so the ones beside it move over.
 * With `hold` it stays narrowed until the change that removes it lands.
 */
export function narrowOut(element: Element | null, then: () => void, hold = false): void {
  if (!(element instanceof HTMLElement) || !element.offsetWidth) return then();
  leave(
    element,
    [
      { maxWidth: element.offsetWidth + 'px', opacity: 1, overflow: 'hidden' },
      {
        maxWidth: '0px',
        opacity: 0,
        overflow: 'hidden',
        paddingInline: '0px',
        marginInline: '0px',
        borderWidth: '0px',
      },
    ],
    then,
    { hold },
  );
}

const widths = new WeakMap<Element, Animation>();

/** A box whose content just changed glides from the width it had (`from`) to the one it has now, overshooting a little. */
export function morphWidth(element: Element | null, from: number): void {
  if (!(element instanceof HTMLElement)) return;
  // one still gliding stops where it is (`from` was taken there), so the new width is the one it rests at
  widths.get(element)?.cancel();
  const to = element.offsetWidth;
  if (Math.abs(to - from) < 2) return;
  const spring = 'cubic-bezier(0.34, 1.36, 0.64, 1)';
  const glide = animate(element, [{ width: from + 'px' }, { width: to + 'px' }], 420, spring);
  if (glide) widths.set(element, glide);
}

/** Something the reader just did, done: a short swell (the review pill, the ring at 100%). */
export function pop(element: Element | null): void {
  animate(element, [{ scale: 1 }, { scale: 1.06, offset: 0.4 }, { scale: 1 }], 320);
}

/** Changes the page in `change` (synchronously), cross-fading from how it looked before. */
export function crossFade(change: () => void): void {
  if (typeof document.startViewTransition !== 'function' || !motionAllowed()) {
    change();
    return;
  }
  document.startViewTransition(change);
}

/**
 * A label that now says something else rolls: what it said (`was`) lifts out blurred over it, and the new
 * words rise in; `down` the other way (a number that shrank). The old words are its parent's `::after`
 * (base.css's `[data-was]`), never text in the page, so what the label reads stays only what it says now.
 */
export function rollLabel(label: Element | null, was: string, direction: 'up' | 'down' = 'up'): void {
  const stage = label?.parentElement;
  if (!(label instanceof HTMLElement) || !stage || !was || !motionAllowed() || typeof stage.animate !== 'function')
    return;
  const away = direction === 'up' ? '-70%' : '70%';
  const from = direction === 'up' ? '70%' : '-70%';
  stage.dataset.was = was;
  stage.animate(
    [
      { opacity: 1, translate: '0 0', filter: 'blur(0)' },
      { opacity: 0, translate: `0 ${away}`, filter: 'blur(4px)' },
    ],
    { duration: 220, easing: MOTION.easeIn, pseudoElement: '::after' },
  );
  animate(
    label,
    [
      { opacity: 0, translate: `0 ${from}`, filter: 'blur(4px)' },
      { opacity: 1, translate: '0 0', filter: 'blur(0)' },
    ],
    320,
    MOTION.easeOut,
    60,
  );
}

/**
 * Two labels stacked in one place trade it as rollLabel's words do: `out` lifts away blurred, `into` rises in. For
 * a label that holds more than words (an icon and words: CopiedLabel), which rollLabel's `::after` can't draw. `out`
 * is already hidden (visibility): it shows only while it leaves. Without one (it's gone from the page), `into` only
 * rises in.
 */
export function rollSwap(out: Element | null, into: Element | null, direction: 'up' | 'down' = 'up'): void {
  const away = direction === 'up' ? '-70%' : '70%';
  const from = direction === 'up' ? '70%' : '-70%';
  if (out instanceof HTMLElement && motionAllowed() && typeof out.animate === 'function')
    out.animate(
      [
        { visibility: 'visible', opacity: 1, translate: '0 0', filter: 'blur(0)' },
        { visibility: 'visible', opacity: 0, translate: `0 ${away}`, filter: 'blur(4px)' },
      ],
      { duration: 220, easing: MOTION.easeIn },
    );
  animate(
    into,
    [
      { opacity: 0, translate: `0 ${from}`, filter: 'blur(4px)' },
      { opacity: 1, translate: '0 0', filter: 'blur(0)' },
    ],
    320,
    MOTION.easeOut,
    60,
  );
}

/**
 * One character of a ticking number that now reads something else (Ticker): it slides up inside its own
 * clip, what it read (`was`) going out the top as its `::after` (base.css's `[data-was]`), the new one coming
 * in from below. No fade and no blur, so a counter that ticks every second never blinks.
 */
export function rollChar(cell: Element | null, was: string): void {
  if (!(cell instanceof HTMLElement) || !motionAllowed() || typeof cell.animate !== 'function') return;
  const options = { duration: MOTION.move + 40, easing: MOTION.easeOut };
  if (was) {
    cell.dataset.was = was;
    cell.animate(
      [
        { opacity: 1, translate: '0 0' },
        { opacity: 1, translate: '0 -100%' },
      ],
      { ...options, pseudoElement: '::after' },
    );
  }
  cell.firstElementChild?.animate([{ translate: '0 100%' }, { translate: '0 0' }], options);
}
