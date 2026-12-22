// A menu that pops over the page. The browser's popover keeps its open state, closes it on
// Esc or a click outside, and puts it above everything, as <dialog> does for the dialogs.

import { useId, useRef, type ReactNode, type Ref } from 'react';
import { Check } from 'lucide-react';
import { cn } from './cn.ts';
import { IconButton } from './IconButton.tsx';
import { Kbd } from './Kbd.tsx';
import { SwitchTrack } from './Switch.tsx';
import { tipAttrs } from './Tip.tsx';
import { cssPx } from './zoom.ts';

/**
 * What floats over the page (a menu, a hover card, a tooltip, a list of suggestions): its edge and its surface. On a
 * light theme the raised color is the code's own, so the paper tone sets it off what it floats over. Each adds its own
 * radius, padding and shadow by its size.
 */
export const FLOAT = 'border border-line-strong bg-raised text-text light:bg-bg';
// it grows from its button's corner, and goes quicker than it came
const MENU =
  'fixed inset-auto m-0 max-h-[calc(var(--screen-h)-80px)] w-[300px] origin-top-right overflow-y-auto rounded-lg p-2 text-md opacity-0 shadow-2 [scale:0.96] [transition:opacity_var(--motion-exit),scale_var(--motion-exit),translate_var(--motion-exit),display_var(--motion-exit)_allow-discrete,overlay_var(--motion-exit)_allow-discrete] [translate:0_-4px] [&:popover-open]:opacity-100 [&:popover-open]:[scale:1] [&:popover-open]:[transition:opacity_var(--motion-enter),scale_var(--motion-enter),translate_var(--motion-enter),display_var(--motion-enter)_allow-discrete,overlay_var(--motion-enter)_allow-discrete] [&:popover-open]:[translate:0_0] starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:[scale:0.96] starting:[&:popover-open]:[translate:0_-4px]';
/** A menu's row: an item, a switch, or an option of a list that floats (ChipSelect's suggestions) */
export const ITEM =
  'flex w-full items-center gap-2 rounded-md px-2 py-1 text-left not-disabled:hover:bg-hover-bg focus-visible:bg-hover-bg focus-visible:-outline-offset-2 [&_kbd]:text-muted';
const DANGER = 'text-danger [--tone:var(--danger)] not-disabled:hover:bg-tone-tint focus-visible:bg-tone-tint';

interface MenuProps {
  /** The trigger's id */
  id?: string;
  /** The trigger's tooltip and accessible name */
  label: string;
  /** What the trigger shows */
  trigger: ReactNode;
  triggerClass?: string;
  className?: string;
  /** Which of its button's edges the menu lines up with: end (the default, for buttons on the right), start for one on the left */
  align?: 'start' | 'end';
  /** The panel's data-part, for a menu the page finds on its own (ThemeMenu's); `menu` without it */
  part?: string;
  children: ReactNode;
}

export function Menu({ id, label, trigger, triggerClass, className, align = 'end', part, children }: MenuProps) {
  const popoverId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <IconButton
        id={id}
        label={label}
        className={triggerClass}
        popoverTarget={popoverId}
        onClick={(event) => placeUnder(menuRef.current, event.currentTarget, align)}
      >
        {trigger}
      </IconButton>
      <MenuPanel panelRef={menuRef} id={popoverId} className={className} part={part}>
        {children}
      </MenuPanel>
    </>
  );
}

interface MenuPanelProps {
  id?: string;
  className?: string;
  panelRef?: Ref<HTMLDivElement>;
  /** It opened or closed, by whatever means (a pick, Esc, a click outside) */
  onToggle?: (open: boolean) => void;
  /** Its data-part: `menu` without it */
  part?: string;
  children: ReactNode;
}

/**
 * The menu itself, without a button: `Menu` opens it under its own, and a page whose button is
 * somewhere else opens it with `showPopover()` and places it.
 */
export function MenuPanel({ id, className, panelRef, onToggle, part = 'menu', children }: MenuPanelProps) {
  return (
    <div
      ref={panelRef}
      id={id}
      popover='auto'
      role='menu'
      data-part={part}
      className={cn(FLOAT, MENU, className)}
      onToggle={onToggle && ((event) => onToggle(event.newState === 'open'))}
    >
      {children}
    </div>
  );
}

/**
 * The menu opens under its trigger, lined up with its right edge (or its left, `start`), and is kept
 * 8px inside the window either way once it's open and has a size.
 */
export function placeUnder(menu: HTMLElement | null, trigger: HTMLElement, align: 'start' | 'end') {
  if (!menu) return;
  const rect = trigger.getBoundingClientRect();
  menu.style.top = cssPx(rect.bottom) + 6 + 'px';
  if (align === 'start') {
    menu.style.right = 'auto';
    menu.style.left = Math.max(8, cssPx(rect.left)) + 'px';
  } else {
    menu.style.left = 'auto';
    menu.style.right = Math.max(8, cssPx(window.innerWidth - rect.right)) + 'px';
  }
  // the popover opens after this click: measured then
  requestAnimationFrame(() => {
    const box = menu.getBoundingClientRect();
    if (!box.width) return;
    if (box.left < 8 || box.right > window.innerWidth - 8) {
      const most = cssPx(window.innerWidth - box.width) - 8;
      menu.style.right = 'auto';
      menu.style.left = Math.max(8, Math.min(cssPx(box.left), most)) + 'px';
    }
  });
}

function closeMenu(item: HTMLElement) {
  item.closest<HTMLElement>('[popover]')?.hidePopover?.();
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
    <button
      data-part='menu-item'
      {...data}
      id={id}
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      className={cn(ITEM, danger && DANGER)}
      disabled={disabled}
      onClick={(event) => {
        closeMenu(event.currentTarget);
        onSelect();
      }}
    >
      {icon}
      <span className='min-w-0 flex-1'>{children}</span>
      {hint !== undefined && <span className='text-xs whitespace-nowrap text-faint'>{hint}</span>}
      {shortcut && <Kbd combo={shortcut} />}
      {checked && <Check size={13} data-part='menu-check' className='flex-none text-accent' />}
    </button>
  );
}

/**
 * Whether a pointer button is down now. macOS fires contextmenu on the press, not the release, and the
 * menu is opened from an effect, a frame or so later: by then a quick tap may already be over, so the
 * press is followed from here rather than from the event.
 */
let held = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (held = true), true);
  window.addEventListener('pointerup', () => (held = false), true);
  window.addEventListener('pointercancel', () => (held = false), true);
  window.addEventListener('blur', () => (held = false));
}

/** An open menu at a point (a right-click, under a row): its top left corner there, kept 8px inside the window. */
export function placeAt(menu: HTMLElement, x: number, y: number) {
  const { width, height } = menu.getBoundingClientRect();
  menu.style.right = 'auto';
  // in CSS px, as the menu's own 8px margin is
  const [left, top, right, bottom] = [x, y, window.innerWidth - width, window.innerHeight - height].map(cssPx);
  menu.style.left = Math.max(8, Math.min(left, right - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(top, bottom - 8)) + 'px';
}

/**
 * Opens a menu panel at a point (a right-click's, in screen px), kept inside the window once it has a size. Called
 * from the contextmenu event (lens) or from an effect a frame later (sprig): either way it waits for a press that's
 * still down. `onCancel`: the press that opened it was cancelled, so it never opened.
 */
export function openAt(menu: HTMLElement | null, x: number, y: number, onCancel?: () => void) {
  if (!menu) return;
  const show = () => {
    // happy-dom has no popovers: the page tests click its items as they are
    if (!menu.matches(':popover-open')) menu.showPopover?.();
    placeAt(menu, x, y);
  };
  if (!held) return show();
  // opened while the button is down, the popover's light dismiss would close it on the release
  const settle = (event: Event) => {
    window.removeEventListener('pointerup', settle, true);
    window.removeEventListener('pointercancel', settle, true);
    if (event.type === 'pointerup') setTimeout(show);
    else onCancel?.();
  };
  window.addEventListener('pointerup', settle, true);
  window.addEventListener('pointercancel', settle, true);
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
    <button
      data-part='menu-switch'
      id={id}
      role='menuitemcheckbox'
      aria-checked={checked}
      className={ITEM}
      {...tipAttrs(tip)}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className='min-w-0 flex-1'>{children}</span>
      {shortcut && <Kbd combo={shortcut} />}
      <SwitchTrack checked={checked} />
    </button>
  );
}

export function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div data-part='menu-section' role='group' aria-label={title}>
      <div className='eyebrow px-2 pt-2 pb-1'>{title}</div>
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <div data-part='menu-separator' className='my-1 h-px bg-line' role='separator' />;
}
