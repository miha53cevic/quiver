import type { ReactNode } from 'react';
import { cn } from './cn.ts';

interface SettingRowProps {
  label: ReactNode;
  /** The control's id, when clicking the label should work it (a switch) */
  htmlFor?: string;
  hint?: ReactNode;
  hintId?: string;
  disabled?: boolean;
  /** The controls one under another, at the end (a field and an option beside it), instead of in a row */
  stack?: boolean;
  /** The row's room where it sits (a settings page wider than a dialog) */
  className?: string;
  /** The control, and a keycap before it when it has a key */
  children?: ReactNode;
}

/** One setting: its name and a line on what it does, its control at the end. Rows stack with a line between. */
export function SettingRow({ label, htmlFor, hint, hintId, disabled, stack, className, children }: SettingRowProps) {
  return (
    <div
      data-part='setting'
      data-disabled={disabled || undefined}
      className={cn(
        'flex items-center gap-3 border-b border-line py-2 last:border-b-0 data-disabled:opacity-(--disabled)',
        className,
      )}
    >
      <div className='min-w-0 flex-1'>
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <div>{label}</div>}
        {hint && (
          <div id={hintId} className='text-xs/[1.45] text-faint [&_code]:text-muted'>
            {hint}
          </div>
        )}
      </div>
      {children && (
        <div
          data-part='setting-controls'
          className={cn('flex min-w-0 flex-none items-center gap-2 [&_kbd]:text-muted', stack && 'flex-col items-end')}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/** A settings page's small-caps heading, over its rows */
export function SettingsTitle({ children }: { children: ReactNode }) {
  return <h3 className='eyebrow mt-0 mb-1'>{children}</h3>;
}
