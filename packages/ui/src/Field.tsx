import type { CSSProperties, InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from './cn.ts';
import { X } from 'lucide-react';
import { IconButton } from './IconButton.tsx';
import { InputGroup, InputGroupAddon, InputGroupInput } from './shadcn/input-group.tsx';

const HEIGHTS = { sm: 'h-7', md: 'h-8', lg: 'h-9' };

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'className' | 'style'> {
  /** sm: beside other controls · md: a filter · lg: what a dialog or a screen is about */
  size?: 'sm' | 'md' | 'lg';
  /** Before the text */
  icon?: ReactNode;
  /** A ref, a range, a number: typed in the code font */
  mono?: boolean;
  /** After the text, inside the box: a key, an option that goes with what's typed ("switch to it") */
  end?: ReactNode;
  /** What's typed won't do: the box takes the error color */
  invalid?: boolean;
  /** Shows a clear button while there is text */
  onClear?: () => void;
  clearId?: string;
  clearLabel?: string;
  /** The field's box, around the input: its class, style and id */
  className?: string;
  style?: CSSProperties;
  wrapperId?: string;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * One line of text to type, on shadcn's InputGroup: the box, an icon before the text, what goes with it and a clear
 * button after it.
 */
export function Field({
  size = 'md',
  icon,
  mono,
  end,
  invalid,
  onClear,
  clearId,
  clearLabel = 'clear',
  className,
  style,
  wrapperId,
  inputRef,
  ...props
}: FieldProps) {
  const clearable = onClear && String(props.value ?? '').trim() !== '';
  return (
    // a div, not a label: a field may sit inside one (a choice's row). A click on the box still lands in the input.
    <InputGroup
      data-part='field'
      data-size={size}
      data-invalid={invalid || undefined}
      className={cn('cursor-text', HEIGHTS[size], className)}
      id={wrapperId}
      style={style}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.querySelector('input')?.focus()}
    >
      {icon && <InputGroupAddon>{icon}</InputGroupAddon>}
      <InputGroupInput
        ref={inputRef}
        type='text'
        spellCheck={false}
        autoComplete='off'
        aria-invalid={invalid || undefined}
        {...props}
        // shadcn's Input has no color of its own: what's typed reads as text wherever the field sits
        className={cn('text-foreground', size === 'lg' && 'md:text-base', mono && 'font-mono')}
      />
      {(end || clearable) && (
        <InputGroupAddon align='inline-end'>
          {end}
          {clearable && (
            <IconButton id={clearId} size='xs' label={clearLabel} tip={false} onClick={onClear}>
              <X size={12} />
            </IconButton>
          )}
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
