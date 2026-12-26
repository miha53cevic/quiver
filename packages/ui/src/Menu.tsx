// A menu that pops over the page: Base UI's Menu in shadcn's DropdownMenu look, its items shadcn's. Base UI keeps it
// open or closed, closes it on Esc, a click outside or a pick, moves through it with the arrows, and places it against
// its button (`Menu`) or a spot (`MenuPanel`: a right-click, a button of the page's own), inside the window.
// A menu stays in the page while closed (its Portal's keepMounted): the lens app picks a theme by clicking its row
// (`#theme-<name>`), and the page tests read a menu's rows without opening it.

import { Menu as Base } from '@base-ui/react/menu';
import { type ReactElement, type ReactNode, useRef } from 'react';
import { Check } from 'lucide-react';
import { cn } from './cn.ts';
import { IconButton } from './IconButton.tsx';
import { Kbd } from './Kbd.tsx';
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from './shadcn/dropdown-menu.tsx';
import { SwitchTrack } from './Switch.tsx';
import { tipAttrs } from './Tip.tsx';

// shadcn's dropdown-menu-content, at a width of its own rather than its anchor's (a spot has none)
const POPUP =
  'max-h-[min(calc(var(--available-height)-16px),calc(var(--screen-h)-80px))] w-[300px] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95';

/** A point on the screen, in px as a pointer event gives it (a right-click's) */
export interface MenuPoint {
  x: number;
  y: number;
}

interface PopupProps {
  id?: string;
  className?: string;
  /** What it sits against: its trigger when left out */
  anchor?: Element | MenuPoint | null;
  side?: 'top' | 'bottom';
  /**
   * Which of the anchor's edges it lines up with: end (for a button on the right), start for one on the left. At a
   * point it starts there (a right-click's menu), unless `end` puts its right edge there.
   */
  align?: 'start' | 'end';
  /** Its data-part, for a menu the page finds on its own (ThemeMenu's); `menu` without it */
  part?: string;
  /** Its trigger's id, as `data-menu-of`: the menu sits at the end of the page, not by its button */
  of?: string;
  children: ReactNode;
}

function Popup({ id, className, anchor, side = 'bottom', align, part = 'menu', of, children }: PopupProps) {
  const point = anchor && 'x' in anchor;
  return (
    <Base.Portal keepMounted>
      <Base.Positioner
        anchor={point ? spot(anchor) : anchor}
        side={side}
        align={align ?? (point ? 'start' : 'end')}
        sideOffset={point ? 0 : 6}
        collisionPadding={8}
        className='isolate z-50 outline-none'
      >
        <Base.Popup id={id} data-part={part} data-menu-of={of} className={cn(POPUP, className)}>
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
}

// as Floating UI reads a point: a rectangle with no size
const spot = ({ x, y }: MenuPoint) => ({
  getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }),
});

interface MenuProps extends Omit<PopupProps, 'anchor' | 'id' | 'of'> {
  /** The trigger's id */
  id?: string;
  /** The trigger's tooltip and accessible name */
  label?: string;
  /** What the trigger shows, in an IconButton */
  trigger?: ReactNode;
  triggerClass?: string;
  /** A trigger of the page's own instead (a Button with words, a Tag), given its own label */
  button?: ReactElement;
  /** It opened or closed, by whatever means (its trigger, a pick, Esc, a click outside) */
  onOpenChange?: (open: boolean) => void;
}

/** A menu under its button: an IconButton of `trigger`, or the page's own `button`. */
export function Menu({ id, label, trigger, triggerClass, button, onOpenChange, ...popup }: MenuProps) {
  return (
    <Base.Root onOpenChange={onOpenChange && ((open) => onOpenChange(open))}>
      <Base.Trigger
        render={
          button ?? (
            <IconButton id={id} label={label ?? ''} className={triggerClass}>
              {trigger}
            </IconButton>
          )
        }
      />
      <Popup of={id} {...popup} />
    </Base.Root>
  );
}

interface MenuPanelProps extends PopupProps {
  open: boolean;
  /** Esc, a click outside or a pick closed it: the page's state follows */
  onOpenChange: (open: boolean) => void;
  /** It's shut and gone from sight, its exit over: for what mustn't draw under it (a pick that opens something there) */
  onClosed?: () => void;
}

/**
 * A menu the page opens itself, at a spot or against an element of its own (a right-click's point: `afterPress`
 * says when). Its `open` is the page's state.
 */
export function MenuPanel({ open, onOpenChange, onClosed, anchor, ...popup }: MenuPanelProps) {
  // A page clears its anchor as the menu closes (its state says no menu): placed then as if under a button, the menu
  // would jump its own width to the left for its exit. It closes where it was opened instead.
  // (a ref, not state: a page may pass a new point each render)
  const last = useRef(anchor);
  if (anchor) last.current = anchor;
  return (
    <Base.Root
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) onClosed?.();
      }}
    >
      <Popup anchor={anchor ?? last.current} {...popup} />
    </Base.Root>
  );
}

/**
 * Whether a pointer button is down now. macOS fires contextmenu on the press, not the release, and a menu opened
 * then would take the release for a click outside it (or on the row under the pointer): so the press is followed
 * from here, and the menu opens once it's over.
 */
let held = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (held = true), true);
  window.addEventListener('pointerup', () => (held = false), true);
  window.addEventListener('pointercancel', () => (held = false), true);
  window.addEventListener('blur', () => (held = false));
}

/**
 * Runs `open` (a right-click menu's) once the press that asked for it is over: at once after a release, or when it
 * comes. `onCancel`: the press was cancelled, so nothing opens.
 */
export function afterPress(open: () => void, onCancel?: () => void) {
  if (!held) return open();
  const settle = (event: Event) => {
    window.removeEventListener('pointerup', settle, true);
    window.removeEventListener('pointercancel', settle, true);
    if (event.type === 'pointerup') setTimeout(open);
    else onCancel?.();
  };
  window.addEventListener('pointerup', settle, true);
  window.addEventListener('pointercancel', settle, true);
}

interface MenuItemProps {
  id?: string;
  icon?: ReactNode;
  shortcut?: string;
  /** Quiet words at its right end, where a key would be: a count, "double-click" */
  hint?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /**
   * One of a few, picked here (a theme, a microphone): the row is a radio item, and the picked one shows a tick at its
   * end. Left out, the row is a plain action.
   */
  checked?: boolean;
  /** Data attributes, for the page's own use (`data-mic`) */
  data?: Record<`data-${string}`, string | undefined>;
  onSelect: () => void;
  children: ReactNode;
}

/** An action: the menu closes once it runs. */
export function MenuItem({
  id,
  icon,
  shortcut,
  hint,
  danger,
  disabled,
  checked,
  data,
  onSelect,
  children,
}: MenuItemProps) {
  return (
    <DropdownMenuItem
      data-part='menu-item'
      {...data}
      id={id}
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      variant={danger ? 'destructive' : 'default'}
      disabled={disabled}
      className='gap-2 px-2 [&_kbd]:ml-auto'
      onClick={onSelect}
    >
      {icon}
      <span className='min-w-0 flex-1'>{children}</span>
      {hint !== undefined && <span className='text-xs whitespace-nowrap text-faint'>{hint}</span>}
      {shortcut && <Kbd combo={shortcut} />}
      {checked && <Check size={13} data-part='menu-check' className='flex-none text-primary' />}
    </DropdownMenuItem>
  );
}

interface MenuSwitchProps {
  id?: string;
  shortcut?: string;
  tip?: string;
  /** Can't be changed now: another setting decides it */
  disabled?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

/** A setting turned on or off: the menu stays open, so several can change in a row. */
export function MenuSwitch({ id, shortcut, tip, disabled, checked, onChange, children }: MenuSwitchProps) {
  return (
    <DropdownMenuCheckboxItem
      data-part='menu-switch'
      id={id}
      checked={checked}
      onCheckedChange={(next) => onChange(next)}
      disabled={disabled}
      // the switch says it's on: shadcn's tick stays out
      className='gap-2 px-2 *:data-[slot=dropdown-menu-checkbox-item-indicator]:hidden'
      {...tipAttrs(tip)}
    >
      <span className='min-w-0 flex-1'>{children}</span>
      {shortcut && <Kbd combo={shortcut} />}
      <SwitchTrack checked={checked} />
    </DropdownMenuCheckboxItem>
  );
}

export function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <DropdownMenuGroup data-part='menu-section'>
      <DropdownMenuLabel className='eyebrow px-2 pt-2 pb-1'>{title}</DropdownMenuLabel>
      {children}
    </DropdownMenuGroup>
  );
}

export function MenuSeparator() {
  return <DropdownMenuSeparator data-part='menu-separator' />;
}
