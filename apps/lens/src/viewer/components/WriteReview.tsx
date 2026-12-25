// What gets the review written (again): with an agent picked, a button that has lens run it; otherwise
// the command to run in the reader's own agent. The header's dropdown and the panel's strip both offer it.

import { Sparkles } from 'lucide-react';
import { useLens } from '../store.ts';
import { isBusy } from '../model/status.ts';
import { runAgentReview } from '../actions/agentReview.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';

interface WriteReviewProps {
  label: string;
  size?: 'xs' | 'sm';
  /** The command on its own row (a dropdown's), not in a sentence */
  block?: boolean;
}

export function WriteReview({ label, size = 'sm', block }: WriteReviewProps) {
  const { own, starting, command } = useLens((state) => ({
    own: state.data.agent === null,
    starting: isBusy(state, 'agent-review') || !!state.agentRun?.running,
    command: state.data.review?.command ?? '',
  }));
  if (own) return <CopyCommand command={command} block={block} />;
  return (
    <Button
      data-part='agent-run'
      variant='primary'
      size={size}
      className='self-start'
      disabled={starting}
      onClick={() => void runAgentReview()}
    >
      <Sparkles size={size === 'xs' ? 12 : 13} /> {label}
    </Button>
  );
}
