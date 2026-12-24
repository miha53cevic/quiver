import { Minus, Plus } from 'lucide-react';
import { IconButton } from './IconButton.tsx';
import { ButtonGroup, ButtonGroupText } from './shadcn/button-group.tsx';
import { tipAttrs } from './Tip.tsx';

// each part of the group outlined, so the three read as one control
const PART = 'border-input bg-transparent';

interface StepperProps {
  id?: string;
  /** What is being set: the group's accessible name */
  label: string;
  /** The value as the reader sees it: "12px" */
  value: string;
  /** What the two buttons do, for a screen reader: "Smaller", "Larger" */
  lessLabel: string;
  moreLabel: string;
  /** The value is the first or the last there is: that button is off */
  atMin?: boolean;
  atMax?: boolean;
  onStep: (delta: -1 | 1) => void;
  /** The value is also a button that goes back to the default (the UI size's 100%): its label says where */
  home?: { label: string; onClick: () => void };
}

/**
 * A value among many, one step at a time (the code's size), on shadcn's ButtonGroup: − · the value · +. A few values
 * are a Segmented.
 */
export function Stepper({ id, label, value, lessLabel, moreLabel, atMin, atMax, onStep, home }: StepperProps) {
  const shown = (
    <output className='min-w-[5ch] text-center text-xs text-foreground tabular-nums' aria-live='polite'>
      {value}
    </output>
  );
  return (
    <ButtonGroup data-part='stepper' className='h-7 flex-none' id={id} aria-label={label}>
      <IconButton label={lessLabel} size='sm' className={PART} disabled={atMin} onClick={() => onStep(-1)}>
        <Minus size={13} />
      </IconButton>
      {home ? (
        <ButtonGroupText
          render={<button type='button' />}
          data-part='stepper-home'
          aria-label={home.label}
          {...tipAttrs(home.label)}
          className='bg-transparent px-1 font-normal hover:bg-muted'
          onClick={home.onClick}
        >
          {shown}
        </ButtonGroupText>
      ) : (
        <ButtonGroupText className='bg-transparent px-1 font-normal'>{shown}</ButtonGroupText>
      )}
      <IconButton label={moreLabel} size='sm' className={PART} disabled={atMax} onClick={() => onStep(1)}>
        <Plus size={13} />
      </IconButton>
    </ButtonGroup>
  );
}
