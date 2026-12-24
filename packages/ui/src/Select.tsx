import { Select as SelectRoot, SelectContent, SelectItem, SelectTrigger, SelectValue } from './shadcn/select.tsx';
import { CSPProvider } from '@base-ui/react/csp-provider';
import { cn } from './cn.ts';

interface SelectOption {
  value: string;
  label?: string;
}

interface SelectProps {
  id?: string;
  /** What is being picked: its accessible name */
  label: string;
  value: string;
  options: (string | SelectOption)[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** A control height: xs a chip (the default) · sm beside a small Field or Button (a bar's controls) */
  size?: 'xs' | 'sm';
}

/**
 * One value from a list too long to show side by side (a branch), on shadcn's Select: a trigger as wide as what's
 * picked, opening the list under it. A few values side by side are ui/Segmented.
 */
export function Select({ id, label, value, options, onChange, disabled, size = 'xs' }: SelectProps) {
  // Base UI shows the picked value's label from these
  const items = options.map((option) =>
    typeof option === 'string'
      ? { value: option, label: option }
      : { value: option.value, label: option.label ?? option.value },
  );
  return (
    <SelectRoot
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(picked) => picked !== null && onChange(picked as string)}
    >
      <SelectTrigger
        id={id}
        aria-label={label}
        data-part='select'
        data-size={size}
        data-value={value}
        size='sm'
        // the picked value reads as text wherever the select sits (shadcn colors only its placeholder)
        className={cn('max-w-[260px] min-w-0 text-xs text-foreground', size === 'xs' && 'data-[size=xs]:h-6')}
      >
        <SelectValue className='truncate' />
      </SelectTrigger>
      {/* no <style> of Base UI's: it only hides the list's scrollbar while it sits over its trigger, which this one
          doesn't, and lens's app pages allow no inline style */}
      <CSPProvider disableStyleElements>
        <SelectContent alignItemWithTrigger={false} align='start'>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} data-value={item.value} className='text-xs'>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </CSPProvider>
    </SelectRoot>
  );
}
