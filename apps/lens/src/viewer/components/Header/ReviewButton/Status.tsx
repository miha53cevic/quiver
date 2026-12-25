// What the header's review dropdown says for each state, and its one action.

import { Check } from 'lucide-react';
import type { BuildProgress } from '../../../../cli-app/summary/progress.ts';
import { useLens } from '../../../store.ts';
import { agoText } from '../../../model/status.ts';
import { stopAgentRun } from '../../../actions/agentRuns.ts';
import { WriteReview } from '../../WriteReview.tsx';
import { CheckoutFirst } from './CheckoutFirst.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';

/** No review yet, and the reader's own agent writes it: what to run in it */
export function OwnAgent() {
  const { command, cli } = useLens((state) => ({
    command: state.data.summary?.command ?? '',
    cli: state.data.summary?.cli ?? '',
  }));
  return (
    <>
      <span>Your coding agent does the review: run this in it.</span>
      <CopyCommand block command={command} />
      <span>
        Without the skill, any agent with a shell can follow <CopyCommand command={cli} />.
      </span>
    </>
  );
}

export function Checkout() {
  const checkout = useLens((state) => state.data.summary?.checkout ?? null);
  return checkout && <CheckoutFirst checkout={checkout} />;
}

/** The run's steps, in order: what a Tag shows for each, and which stage it is */
function steps(build: BuildProgress): { stage: BuildProgress['stage']; label: string }[] {
  return [
    { stage: 'changes', label: 'Changes ' + build.done + ' of ' + build.total },
    { stage: 'story', label: 'Story' },
    ...(build.drawings ? [{ stage: 'drawings' as const, label: 'Drawings' }] : []),
  ];
}

/** A run going on: when it last wrote, its steps, and Stop (lens's own) or how to start it again (the reader's) */
export function Running({ build }: { build: BuildProgress }) {
  const ownRun = useLens((state) => state.agentRuns.find((run) => run.kind === 'summary')?.id ?? null);
  // the fixes come after the last step: every step is behind them
  const current =
    build.stage === 'fixes' ? steps(build).length : steps(build).findIndex((step) => step.stage === build.stage);
  return (
    <>
      <span className='flex flex-wrap items-center gap-2'>
        <span className='dot pulse' />
        <b className='font-semibold text-foreground'>Your agent is reviewing</b>
        <span data-part='run-quiet'>{'· last write ' + agoText(build.quietMs) + ' ago'}</span>
      </span>
      <span className='flex flex-wrap gap-1'>
        {steps(build).map((step, stepIndex) => (
          <Tag
            key={step.stage}
            data-part='run-step'
            data-active={stepIndex === current || undefined}
            className={stepIndex === current ? 'bg-muted text-foreground' : undefined}
            icon={stepIndex < current ? <Check size={11} /> : undefined}
          >
            {step.label}
          </Tag>
        ))}
        {build.stage === 'fixes' && (
          <Tag data-part='run-step' data-active='' className='bg-muted text-foreground'>
            Fixing what submit rejected
          </Tag>
        )}
      </span>
      <span>The review opens when it's done.</span>
      {/* lens can't see the reader's own agent: if it died, the way to start it again must still be there. Its own run it can stop. */}
      {ownRun ? (
        <Button
          data-part='run-stop'
          variant='danger'
          size='sm'
          className='self-start'
          onClick={() => void stopAgentRun(ownRun)}
        >
          Stop
        </Button>
      ) : (
        <>
          <span>Agent stopped? Run it again:</span>
          <WriteReview label='Run it again' block />
        </>
      )}
    </>
  );
}

/** A run that wrote nothing for a long time */
export function Stalled({ build }: { build: BuildProgress }) {
  return (
    <>
      <b className='font-semibold text-foreground'>Unfinished</b>
      <span>
        {build.done} of {build.total} changes written, the last {agoText(build.quietMs)} ago. The agent may have
        stopped.
      </span>
      <WriteReview label='Write it again' block />
    </>
  );
}

/** lens's own run failed, or the reader stopped it */
export function Failed({ error }: { error: string }) {
  return (
    <>
      <b className='font-semibold text-foreground'>
        {error === 'Stopped' ? "The agent's review was stopped" : "The agent's review failed"}
      </b>
      {error !== 'Stopped' && (
        <pre
          data-part='run-error'
          className='m-0 rounded-md bg-muted px-2 py-1 font-mono text-xs whitespace-pre-wrap text-foreground'
        >
          {error}
        </pre>
      )}
      <WriteReview label='Try again' block />
    </>
  );
}
