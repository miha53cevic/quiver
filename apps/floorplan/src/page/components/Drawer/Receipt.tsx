// The decisions a send carried: each answer under its question. A picked option is bold, free text
// is the reader's own prose; past three lines an answer is cut off, with "show all".
import { useState } from 'react';
import type { Decided } from '../../../shared/types.ts';
import { cn } from '@quiver/ui/cn.ts';
import { TextLink } from '@quiver/ui/TextLink.tsx';

/** Long enough that three lines of the drawer may not hold it. */
const LONG = 120;

function Answer({ decided }: { decided: Decided }) {
  const [all, setAll] = useState(false);
  const long = decided.answer.length > LONG;
  return (
    <>
      <span
        data-part='sent-answer'
        className={cn(decided.free ? 'whitespace-pre-wrap' : 'font-semibold', long && !all && 'line-clamp-3')}
      >
        {decided.answer}
      </span>
      {long && !all && (
        <TextLink quiet icon={null} className='self-start text-xs text-primary' onClick={() => setAll(true)}>
          show all
        </TextLink>
      )}
    </>
  );
}

export function Receipt({ decided }: { decided: Decided[] }) {
  return (
    <div className='flex flex-col gap-2'>
      {decided.map((entry) => (
        <div key={entry.id} data-part='sent-decision' className='flex flex-col'>
          <span className='text-xs text-muted-foreground'>{entry.title}</span>
          <Answer decided={entry} />
        </div>
      ))}
    </div>
  );
}
