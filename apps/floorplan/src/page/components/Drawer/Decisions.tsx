// This revision's decisions, answered here or in the plan: one answer, shown in both.
import { ListChecks } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';
import { Choice } from '@quiver/ui/Choice.tsx';
import { TextArea } from '@quiver/ui/TextArea.tsx';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { answerLabel, asList, hasAnswer, openRequired } from '../../../shared/answers.ts';
import type { Decision } from '../../../shared/types.ts';
import { closed, reveal, setAnswer } from '../../actions.ts';
import { usePlanner } from '../../store.ts';

function Options({ decision }: { decision: Decision }) {
  const answer = usePlanner((state) => state.answers[decision.id]);
  const recommended = usePlanner((state) => state.defaults[decision.id]);
  const disabled = usePlanner((state) => closed(state.view));
  if (decision.kind === 'text') {
    return (
      <TextArea
        grow
        name={'decision-' + decision.id}
        rows={2}
        disabled={disabled}
        placeholder='Your answer'
        value={typeof answer === 'string' ? answer : ''}
        onChange={(event) => void setAnswer(decision.id, event.target.value)}
      />
    );
  }
  const picked = asList(answer);
  const suggested = asList(recommended);
  const answered = hasAnswer(answer);
  const multi = decision.kind === 'multi';
  return (
    <div className='grid'>
      {decision.options.map((option) => {
        const isRecommended = suggested.includes(option.value);
        return (
          <Choice
            key={option.value}
            type={multi ? 'checkbox' : 'radio'}
            name={'decision-' + decision.id}
            data-value={option.value}
            data-recommended={isRecommended ? '' : undefined}
            checked={picked.includes(option.value)}
            disabled={disabled}
            toggle
            label={option.label}
            hint={option.hint}
            meta={isRecommended ? <span className='text-xs text-faint'>recommended</span> : undefined}
            // the recommendation, outlined until the reader answers: as the plan shows it
            className={
              isRecommended && !answered ? 'outline-1 -outline-offset-1 outline-add outline-dashed' : undefined
            }
            onChange={(checked) => {
              if (!multi) return void setAnswer(decision.id, checked ? option.value : undefined);
              const next = checked ? [...picked, option.value] : picked.filter((value) => value !== option.value);
              void setAnswer(decision.id, next);
            }}
          />
        );
      })}
      {!disabled && (answered || suggested.length > 0) && (
        <span className='flex gap-1'>
          {answered ? (
            <Button
              variant='ghost'
              size='xs'
              data-part='clear-answer'
              onClick={() => void setAnswer(decision.id, undefined)}
            >
              Clear
            </Button>
          ) : (
            <Button
              variant='ghost'
              size='xs'
              data-part='use-recommended'
              onClick={() => void setAnswer(decision.id, multi ? suggested : suggested[0])}
            >
              Use recommended
            </Button>
          )}
        </span>
      )}
    </div>
  );
}

export function Decisions() {
  const decisions = usePlanner((state) => state.decisions);
  const answers = usePlanner((state) => state.answers);
  const revision = usePlanner((state) => state.view?.state.revision ?? 0);
  if (!decisions.length) {
    return (
      <Empty data-part='no-decisions' icon={<ListChecks />} title='Nothing to decide' className='flex-1'>
        Revision {revision} asks no questions.
      </Empty>
    );
  }
  const answered = decisions.filter((decision) => answerLabel(decision, answers[decision.id])).length;
  const required = openRequired(decisions, answers).length;
  return (
    <section data-part='decisions' className='flex flex-col gap-4'>
      <span className='text-xs text-faint'>
        Revision {revision} · {answered} of {decisions.length} answered
        {required > 0 && <span data-part='required-left'> · {required} required left</span>}
      </span>
      {decisions.map((decision) => (
        <div
          key={decision.id}
          data-part='decision'
          data-decision-id={decision.id}
          data-answered={String(Boolean(answerLabel(decision, answers[decision.id])))}
          data-required={decision.required ? '' : undefined}
          className='flex flex-col gap-1'
        >
          <TextLink
            quiet
            icon={null}
            className='flex gap-2 text-xs font-semibold'
            onClick={() => reveal(`[data-decision="${CSS.escape(decision.id)}"]`)}
          >
            {decision.title}
            {decision.required && (
              <Tag data-part='required' color='var(--destructive)' className='font-medium'>
                required
              </Tag>
            )}
          </TextLink>
          <Options decision={decision} />
        </div>
      ))}
    </section>
  );
}
