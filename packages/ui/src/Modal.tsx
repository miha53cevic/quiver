// Every dialog: a modal <dialog> with a fixed header (its title, a muted line, a ✕ when it has one, a bar under them),
// a body that is the only part that scrolls, and a fixed footer (its buttons, or a line). It shows with showModal() and
// closes with close(); Esc, the ✕, and a click on the dim around it, call onClose. The click counts only when the press
// began on the dim too: a drag that selects text in a field and ends outside clicks the dialog as well. Without showModal
// (happy-dom) it falls back to the open attribute. What's inside mounts as it opens and unmounts once its exit has played
// (getAnimations: at once with less motion, or in happy-dom), so each opening starts fresh; through the exit it shows the
// props it last had open, since a closed dialog's parent passes null children. On opening it focuses the element marked
// data-autofocus, else the footer's first enabled button, else the dialog itself without a ring (opened by a key, a ring
// on the ✕ would say it was picked): never the body, which a browser would pick first because a scroller is focusable
// (React's autoFocus runs before showModal and is lost). The lines under the header and over the footer show only while
// the body has text hidden under them.
//
// It rises and fades in, its scrim fades, and both play back as it closes, Esc included. CSS only: @starting-style, and
// display and overlay kept through the exit (allow-discrete). `flex-col` isn't behind [open]: closing drops `open` at once
// while the exit still shows it as flex, and its parts would line up in a row.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn.ts';
import { IconButton } from './IconButton.tsx';

/** A dialog's card, and how it rises in and goes: Modal's, and an app's own dialog's (lens's search palette) */
export const DIALOG =
  'm-auto flex-col overflow-hidden rounded-lg border border-line-strong bg-raised p-0 text-text opacity-0 shadow-3 focus-visible:outline-none [scale:0.98] [transition:opacity_var(--motion-exit),translate_var(--motion-exit),scale_var(--motion-exit),display_var(--motion-exit)_allow-discrete,overlay_var(--motion-exit)_allow-discrete] [translate:0_8px] [&[open]]:flex [&[open]]:opacity-100 [&[open]]:[scale:1] [&[open]]:[transition:opacity_var(--motion-enter),translate_var(--motion-enter),scale_var(--motion-enter),display_var(--motion-enter)_allow-discrete,overlay_var(--motion-enter)_allow-discrete] [&[open]]:[translate:0_0] starting:[&[open]]:opacity-0 starting:[&[open]]:[scale:0.98] starting:[&[open]]:[translate:0_8px]';

/** The dim behind any modal dialog, fading with it: Modal's, Lightbox's, an app's own */
export const SCRIM_DIALOG =
  'backdrop:bg-scrim backdrop:opacity-0 backdrop:[transition:opacity_var(--motion-exit),display_var(--motion-exit)_allow-discrete,overlay_var(--motion-exit)_allow-discrete] [&[open]]:backdrop:opacity-100 [&[open]]:backdrop:[transition:opacity_var(--motion-enter),display_var(--motion-enter)_allow-discrete,overlay_var(--motion-enter)_allow-discrete] starting:[&[open]]:backdrop:opacity-0';

const SIZES = {
  sm: 'max-h-[calc(var(--screen-h)*0.8)] w-[min(440px,calc(var(--screen-w)-32px))]',
  md: 'max-h-[calc(var(--screen-h)*0.8)] w-[min(600px,calc(var(--screen-w)-32px))]',
  // read at length (settings, the shortcuts): one fixed size, so moving between pages never makes it jump
  lg: 'h-[min(36rem,calc(var(--screen-h)*0.85))] max-h-[calc(var(--screen-h)*0.85)] w-[min(800px,calc(var(--screen-w)-32px))]',
  // most of the window: a picture or a drawing, big
  full: 'h-[calc(var(--screen-h)*0.88)] max-h-[calc(var(--screen-h)*0.88)] w-[min(1400px,calc(var(--screen-w)*0.92))]',
};

interface ModalProps {
  open: boolean;
  /** Esc, the ✕, a click on the dim, and whatever the footer's buttons do to close it */
  onClose: () => void;
  /** data-part on the <dialog> */
  part: string;
  /** The <dialog>'s id, for the page's own use */
  id?: string;
  /** sm: 440px (the default) · md: 600px · lg: 800px by 36rem, fixed · full: most of the window; capped by the window */
  width?: keyof typeof SIZES;
  title: ReactNode;
  /** A muted line under the title */
  description?: ReactNode;
  /** A ✕ at the header's end. A dialog with nothing to decide (settings, a list) has one; a question has its buttons */
  closeButton?: boolean;
  /** After the title, before the ✕: what the dialog's view switches on (a drawing's Before / Now) */
  titleEnd?: ReactNode;
  /** Under the title, fixed: what the body scrolls under (a filter) */
  bar?: ReactNode;
  /** The footer row, right-aligned: a flex-1 note first, then the buttons. None: the body runs to the bottom */
  footer?: ReactNode;
  /** The body's own layout, where the column of blocks won't do (a rail beside a page, a drawing on the page's color) */
  bodyClassName?: string;
  /**
   * What's inside stays mounted while it's shut, keeping its state and what it loaded (lens's Settings, whose
   * controls also answer keys while it's shut). Without it each opening starts fresh.
   */
  keepMounted?: boolean;
  /** Extra attributes on the <dialog> (data-kind, …) */
  data?: Record<`data-${string}`, string | undefined>;
  /** The body: the only part that scrolls */
  children: ReactNode;
}

export function Modal(props: ModalProps) {
  const { open, onClose, part, id, width = 'sm', closeButton, keepMounted } = props;
  // the content stays mounted from opening until the exit has played
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  // what it shows: the props while open, the last open ones while it plays its exit (a closed dialog's parent passes
  // null children and its closed title), the current ones once it's gone
  const last = useRef(props);
  if (open) last.current = props;
  const { title, description, titleEnd, bar, footer, bodyClassName, data, children } =
    open || shown ? last.current : props;
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pressedDim = useRef(false);
  const [edges, setEdges] = useState({ top: false, bottom: false });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal?.();
      const first =
        dialog.querySelector<HTMLElement>('[data-autofocus]') ??
        dialog.querySelector<HTMLElement>('[data-part="modal-foot"] button:not(:disabled)');
      if (first) first.focus();
      else dialog.focus({ focusVisible: false });
    }
    if (open) return;
    // closed by us, or already by the browser (Esc): either way its exit transitions are running now
    if (dialog.open) dialog.close();
    const exits = dialog.getAnimations?.() ?? [];
    let cancelled = false;
    Promise.all(exits.map((exit) => exit.finished)).then(
      () => !cancelled && setShown(false),
      () => {}, // reopened mid-exit: the transition was cancelled, and the content stays
    );
    return () => {
      cancelled = true;
    };
  }, [open]);

  const measure = () => {
    const el = body.current;
    if (!el) return;
    const top = el.scrollTop > 0;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    setEdges((now) => (now.top === top && now.bottom === bottom ? now : { top, bottom }));
  };
  // the body or what's in it changes size (a step folds, a list grows): the lines follow
  useLayoutEffect(() => {
    const el = body.current;
    if (!el || !open) return;
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [open]);

  return (
    <dialog
      ref={ref}
      id={id}
      tabIndex={-1}
      data-part={part}
      {...data}
      open={open && !ref.current?.showModal ? true : undefined}
      onClose={onClose}
      // the form fills the dialog, so a target of the dialog itself is the dim
      onPointerDown={(event) => (pressedDim.current = event.target === event.currentTarget)}
      onClick={(event) => pressedDim.current && event.target === event.currentTarget && onClose()}
      className={cn(DIALOG, SCRIM_DIALOG, SIZES[width])}
    >
      {(shown || keepMounted) && (
        <form method='dialog' className='flex min-h-0 flex-1 flex-col' onSubmit={(event) => event.preventDefault()}>
          <div
            data-part='modal-head'
            data-edge={edges.top || undefined}
            className={cn(
              'flex flex-none flex-col gap-1 border-b px-5 pt-5 pb-3 motion-colors',
              edges.top ? 'border-line' : 'border-transparent',
            )}
          >
            <div className={cn('flex items-center gap-3', closeButton && '-my-1')}>
              {/* the app's serif, as its name is written (Brand): a dialog's title is a heading */}
              <h2 className='m-0 min-w-0 truncate font-serif text-lg font-bold'>{title}</h2>
              {titleEnd ?? <span className='flex-1' />}
              {closeButton && (
                <IconButton data-part='modal-close' className='-mr-2' label='Close' tip={false} onClick={onClose}>
                  <X size={15} />
                </IconButton>
              )}
            </div>
            {description && <p className='m-0 text-sm text-muted'>{description}</p>}
            {bar}
          </div>
          <div
            ref={body}
            data-part='modal-body'
            onScroll={measure}
            className={cn(
              'flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-1',
              footer === undefined && 'pb-5',
              bodyClassName,
            )}
          >
            {children}
          </div>
          {footer !== undefined && (
            <div
              data-part='modal-foot'
              data-edge={edges.bottom || undefined}
              className={cn(
                'flex flex-none items-center justify-end gap-2 border-t px-5 pt-3 pb-5 motion-colors',
                edges.bottom ? 'border-line' : 'border-transparent',
              )}
            >
              {footer}
            </div>
          )}
        </form>
      )}
    </dialog>
  );
}
