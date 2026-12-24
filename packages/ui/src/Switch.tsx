import { useId, type ReactNode } from 'react';
import clsx from 'clsx';
import { cn } from './cn.ts';
import { Switch as SwitchControl } from './shadcn/switch.tsx';

/**
 * The on / off track drawn alone, as shadcn's Switch draws it: a `MenuSwitch` puts it at the end of its row, which
 * is the control (a switch of its own inside it would be a button in a button).
 */
export function SwitchTrack({ checked }: { checked: boolean }) {
  return (
    <span
      data-part='switch-track'
      data-checked={checked ? '' : undefined}
      className={clsx(
        'relative inline-flex h-[18.4px] w-8 flex-none items-center rounded-full border border-transparent transition-all',
        checked ? 'bg-primary' : 'bg-input dark:bg-input/80',
      )}
      aria-hidden
    >
      <span
        className={clsx(
          'block size-4 rounded-full transition-transform',
          checked
            ? 'translate-x-[calc(100%-2px)] bg-background dark:bg-primary-foreground'
            : 'bg-background dark:bg-foreground',
        )}
      />
    </span>
  );
}

interface SwitchProps {
  id?: string;
  /** Its name, when nothing visible gives one: no <label> around it, no words of its own */
  label?: string;
  checked: boolean;
  /** Can't be changed now: another setting decides it */
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  /** Words before the track, which name it too (sprig's "Use gh") */
  children?: ReactNode;
}

/** A setting turned on or off, outside a menu (Settings' rows), on shadcn's Switch. In a menu it is a `MenuSwitch`. */
export function Switch({ id, label, checked, disabled, onChange, className, children }: SwitchProps) {
  const ownId = useId();
  const controlId = id ?? (children ? ownId : undefined);
  const control = (
    // a real button holding the id (Base UI gives the id to its hidden input otherwise), so a <label htmlFor>
    // and a page's #id find the switch itself
    <SwitchControl
      nativeButton
      render={<button type='button' id={controlId} />}
      data-part='switch'
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => onChange(next)}
      className={children ? undefined : className}
    />
  );
  if (!children) return control;
  // the words name it and take its click. Beside the switch, not around it: a <label> around Base UI's switch hands
  // a click back and forth with its hidden input
  return (
    <span
      data-part='switch-label'
      data-disabled={disabled ? '' : undefined}
      className={cn(
        'inline-flex flex-none items-center gap-2 text-xs text-muted-foreground data-disabled:opacity-50',
        className,
      )}
    >
      <label htmlFor={controlId} className='cursor-pointer in-data-disabled:cursor-default'>
        {children}
      </label>
      {control}
    </span>
  );
}
