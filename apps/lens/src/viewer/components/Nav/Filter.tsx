import { Search } from 'lucide-react';
import { Field } from '@quiver/ui/Field.tsx';

interface FilterProps {
  inputId?: string;
  clearId?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** A filter box over the tree: Esc or ✕ clears it. */
export function Filter({ inputId, clearId, placeholder, value, onChange }: FilterProps) {
  return (
    <Field
      data-part='nav-filter'
      className='sticky top-[calc(-1*calc(var(--spacing)*4))] z-10 mb-2'
      icon={<Search size={13} />}
      id={inputId}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        onChange('');
        event.currentTarget.blur();
      }}
      onClear={() => onChange('')}
      clearId={clearId}
      clearLabel='clear filter'
    />
  );
}
