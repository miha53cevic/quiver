// Every dialog, on Base UI's Dialog in shadcn's look (its overlay and content): a fixed header (its title, a muted line,
// a ✕ when it has one, a bar under them), a body that is the only part that scrolls, and a fixed footer (its buttons,
// or a line). Base UI opens and closes it, traps the focus, and closes it on Esc or a click on the dim (onClose); it
// stays mounted until its exit has played, showing the props it last had open (a closed dialog's parent passes null
// children). On opening it focuses the element marked data-autofocus, else the footer's first enabled button, else the
// dialog itself (opened by a key, a ring on the ✕ would say it was picked): never the body. The lines under the header
// and over the footer show only while the body has text hidden under them.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { cn } from './cn.ts';
import { IconButton } from './IconButton.tsx';

/**
 * A dialog's card, and how it comes and goes: shadcn's dialog-content (centered, its zoom and fade), as a column with
 * no padding of its own. Modal's, and an app's own dialog's on Base UI (lens's search palette)
 */
export const DIALOG =
  'fixed top-1/2 left-1/2 z-50 flex -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-popover text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95';

/** The dim behind any dialog, fading with it (shadcn's dialog-overlay, in quiver's scrim): Modal's, Lightbox's, an app's own */
export const SCRIM =
  'fixed inset-0 isolate z-50 bg-scrim duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0';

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
  /** data-part on the dialog */
  part: string;
  /** The dialog's id, for the page's own use */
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
  /** Extra attributes on the dialog (data-kind, …) */
  data?: Record<`data-${string}`, string | undefined>;
  /** The body: the only part that scrolls */
  children: ReactNode;
}

export function Modal(props: ModalProps) {
  const { open, onClose, part, id, width = 'sm', closeButton, keepMounted } = props;
  // what it shows: the props while open, the last open ones through its exit (a closed dialog's parent passes null
  // children and its closed title)
  const last = useRef(props);
  if (open) last.current = props;
  const { title, description, titleEnd, bar, footer, bodyClassName, data, children } = last.current;
  const body = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });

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
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal keepMounted={keepMounted}>
        <Dialog.Backdrop data-part='scrim' className={SCRIM} />
        <Dialog.Popup
          id={id}
          data-part={part}
          {...data}
          initialFocus={(): HTMLElement | true => {
            const popup = body.current?.closest<HTMLElement>('[role="dialog"]');
            return (
              popup?.querySelector<HTMLElement>('[data-autofocus]') ??
              popup?.querySelector<HTMLElement>('[data-part="modal-foot"] button:not(:disabled)') ??
              popup ??
              true
            );
          }}
          className={cn(DIALOG, SIZES[width])}
        >
          <div
            data-part='modal-head'
            data-edge={edges.top || undefined}
            className={cn(
              'flex flex-none flex-col gap-1 border-b px-5 pt-5 pb-3 motion-colors',
              edges.top ? 'border-border' : 'border-transparent',
            )}
          >
            <div className={cn('flex items-center gap-3', closeButton && '-my-1')}>
              {/* the app's serif, as its name is written (Brand): a dialog's title is a heading */}
              <Dialog.Title className='m-0 min-w-0 truncate font-serif text-base font-bold'>{title}</Dialog.Title>
              {titleEnd ?? <span className='flex-1' />}
              {closeButton && (
                <Dialog.Close
                  render={<IconButton data-part='modal-close' className='-mr-2' label='Close' tip={false} />}
                >
                  <X size={15} />
                </Dialog.Close>
              )}
            </div>
            {description && (
              <Dialog.Description className='m-0 text-xs text-muted-foreground'>{description}</Dialog.Description>
            )}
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
                edges.bottom ? 'border-border' : 'border-transparent',
              )}
            >
              {footer}
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
