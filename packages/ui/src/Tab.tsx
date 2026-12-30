import { Children, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from 'react';
import { cn } from './cn.ts';
import { X } from 'lucide-react';
import { IconButton } from './IconButton.tsx';
import { tipAttrs } from './Tip.tsx';

/** A button on a tab, shown on the tab in front and on the one under the pointer. */
export const TAB_BUTTON =
  'invisible group-hover/tab:visible group-focus-within/tab:visible group-data-active/tab:visible';

interface TabProps {
  active: boolean;
  /** What the tab shows: an icon or a status, the name, a detail */
  children: ReactNode;
  onSelect?: () => void;
  onDoubleClick?: () => void;
  /** Without it the tab can't be closed and has no close button: the only one there is */
  onClose?: () => void;
  /** A right-click on it: the page's own menu for the tab */
  onContextMenu?: (event: MouseEvent) => void;
  /** The close button's name: "Close orders.ts" */
  closeLabel?: string;
  /** More buttons before the close one (ui/IconButton, size sm): shown with it */
  actions?: ReactNode;
  /** The code's font, for a tab named by a file */
  mono?: boolean;
  /**
   * An icon tab (floorplan's drawer): the tab shows only its icon, as a round button the size of a control, and this
   * names it and is its tooltip. Its badge, if any, sits in the children, placed absolute.
   */
  label?: string;
  /** The key that does the same, shown in an icon tab's tooltip */
  shortcut?: string;
  /** On its main button, the one that is the tab */
  id?: string;
  /**
   * Joined to the editor under it, as an editor's tabs are (the viewer's file tabs): square, ruled
   * off from the next, the one in front in the editor's own surface with the accent along its top.
   */
  flat?: boolean;
  /**
   * Its buttons keep no room: they show over the tab's end while it's hovered or focused, covering the
   * words' end, so a tab is as wide as its words and never changes width (the app's strip).
   */
  floatButtons?: boolean;
  className?: string;
  /** On the tab (the strip widens it in) */
  tabRef?: Ref<HTMLDivElement>;
  /** On its main button (to bring the tab in front into sight) */
  mainRef?: Ref<HTMLButtonElement>;
  /** A press on the tab: a strip whose tabs move starts ui/tabSort's drag here (it skips the tab's buttons) */
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  /** Data attributes, for the page's own use (`data-file`, `data-tab`) */
  [data: `data-${string}`]: string | number | undefined;
}

/**
 * A tab's words, with room for how wide they are in front (`font-medium`), so picking a tab doesn't move the
 * ones after it. Words in an element of the page's own keep one weight, or a font whose weights are as wide.
 */
const TabWords = ({ children }: { children: string }) => (
  <span
    className='inline-grid after:invisible after:h-0 after:overflow-hidden after:font-medium after:content-[attr(data-words)]'
    data-words={children}
  >
    {children}
  </span>
);

/**
 * One tab of a row of them (`role='tablist'` on the row): a soft pill, the selected look in front.
 * The middle button closes it, as in a browser; its buttons show on the tab in front and under the pointer
 * (with `floatButtons`, under the pointer only, over its end).
 */
export function Tab({
  active,
  children,
  onSelect,
  onDoubleClick,
  onClose,
  onContextMenu,
  closeLabel,
  actions,
  mono,
  label,
  shortcut,
  id,
  flat,
  floatButtons,
  className,
  tabRef,
  mainRef,
  onPointerDown,
  ...data
}: TabProps) {
  const close = onClose && (
    <IconButton
      size='xs'
      className={TAB_BUTTON}
      data-part='tab-close'
      tip={false}
      label={closeLabel ?? 'Close'}
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <X size={12} />
    </IconButton>
  );
  return (
    <div
      {...data}
      data-part='tab'
      data-active={active || undefined}
      ref={tabRef}
      className={cn(
        // the focus ring goes around the whole tab, its buttons included
        'group/tab flex max-w-[280px] flex-none items-center rounded-full border border-transparent pr-1 text-xs whitespace-nowrap text-muted-foreground select-none hover:text-foreground has-[[role=tab]:focus-visible]:outline-2 has-[[role=tab]:focus-visible]:outline-offset-2 has-[[role=tab]:focus-visible]:outline-ring data-active:bg-accent data-active:font-medium data-active:text-foreground data-dragging:text-foreground',
        mono && 'font-mono',
        floatButtons && 'relative pr-2',
        label && 'relative pr-0',
        flat &&
          'h-full rounded-none border-0 border-r border-border pr-2 data-active:border-border data-active:bg-card data-active:shadow-[inset_0_1px_0_var(--primary)] [&>[role=tab]]:rounded-none [&>[role=tab]]:pl-4',
        className,
      )}
      onAuxClick={(event: MouseEvent) => {
        if (event.button === 1) onClose?.();
      }}
      onContextMenu={onContextMenu}
      onPointerDown={onPointerDown}
    >
      <button
        ref={mainRef}
        data-part='tab-main'
        {...tipAttrs(label, { shortcut, side: 'end' })}
        id={id}
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-full py-1 pr-1 pl-3 text-inherit leading-[1.5] focus-visible:outline-none [&_svg]:flex-none',
          label && 'size-8 justify-center p-0',
        )}
        role='tab'
        aria-label={label}
        aria-selected={active}
        onClick={onSelect}
        onDoubleClick={onDoubleClick}
      >
        {Children.map(children, (child) => (typeof child === 'string' ? <TabWords>{child}</TabWords> : child))}
      </button>
      {floatButtons ? (
        <span
          data-part='tab-buttons'
          // solid, in the tab's own color (the page's, the selected tint over it in front): the buttons cover the
          // words' end with no fade. Only the buttons take clicks, so the tab stays clickable up to them
          className='pointer-events-none absolute inset-y-0 right-1 hidden items-center rounded-r-full bg-background pl-1 group-focus-within/tab:flex group-hover/tab:flex group-data-active/tab:[background:linear-gradient(var(--accent),var(--accent)),var(--background)] [&>*]:pointer-events-auto'
        >
          {actions}
          {close}
        </span>
      ) : (
        <>
          {actions}
          {close}
        </>
      )}
    </div>
  );
}
