// One unit: the agent's headline, its concerns, what behaves differently, callers it may
// break, and its code (CodeRows in a code card, as in the Code view).

import { fileStatus } from '../../../shared.ts';
import { ArrowUpRight, Clock, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useLens } from '../../../store.ts';
import { type Unit, unitLabel } from '../../../model/signals.ts';
import { openUnitInCode } from '../../../actions/summary.ts';
import { Banner } from '@quiver/ui/Banner.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { SummaryRun } from '../SummaryRun.tsx';
import { CodeCard, removedCount } from '../../CodeCard/index.tsx';
import { Concerns } from './Concerns.tsx';
import { Changes } from './Changes.tsx';
import { Breaks } from './Breaks.tsx';
import { UnitCode } from './UnitCode.tsx';
import { UnitRuler } from './UnitRuler.tsx';
import { Drawings } from '../Drawings/index.tsx';
import { CheckoutFirst } from '../CheckoutFirst.tsx';
import { runGoing } from '../../../model/status.ts';
import { shownUnit } from '../../../model/plans.ts';
import { AgentText } from '../../AgentText.tsx';
import { NOTE, SUMMARY_COLUMN } from '../const.ts';

// Mounted per unit (SummaryPane's key): another unit starts afresh.
export function UnitPage({ unit }: { unit: Unit }) {
  /** The cite of the "what behaves differently" row under the pointer: its line is tinted in the code */
  const [hoveredCite, setHoveredCite] = useState<string | null>(null);
  const { command, checkout, inCodeView, running, shown } = useLens((state) => ({
    shown: shownUnit(state, unit),
    running: runGoing(state) !== null,
    command: state.data.summary?.command ?? '',
    checkout: state.data.summary?.checkout ?? null,
    inCodeView: state.data.files.some((file) => file.file === unit.displayFile) && unit.ranges.length > 0,
  }));
  const summary = unit.summary;

  return (
    <div data-part='sum-inner' className={SUMMARY_COLUMN}>
      {summary ? (
        <h1
          data-part='sum-headline'
          className='m-0 font-serif text-2xl/[1.22] font-bold tracking-[-0.015em] text-balance text-foreground'
        >
          <AgentText text={summary.headline} />
        </h1>
      ) : (
        <h1
          data-part='sum-headline'
          data-pending=''
          className='m-0 font-mono text-xl/[1.3] font-medium text-balance text-muted-foreground'
        >
          {unitLabel(unit)}
        </h1>
      )}
      {unit.stale ? (
        <Banner
          data-part='sum-note'
          data-stale=''
          tone='var(--mod)'
          icon={<RefreshCw size={14} />}
          title='Out of date'
          alert={false}
          wrap
          inset
          className={NOTE}
        >
          The code changed since this was summarized.{' '}
          {running ? (
            'Your agent is writing it again.'
          ) : checkout ? (
            <CheckoutFirst checkout={checkout} />
          ) : (
            <SummaryRun command={command}>{(copy) => <>Run {copy} again to update it.</>}</SummaryRun>
          )}
        </Banner>
      ) : (
        !summary && (
          <Banner
            data-part='sum-note'
            tone='var(--muted-foreground)'
            icon={<Clock size={14} />}
            alert={false}
            wrap
            inset
            className={NOTE}
          >
            {running ? 'On its way: your agent is writing this summary.' : 'Not summarized yet. '}
            {running ? null : checkout ? (
              <CheckoutFirst checkout={checkout} />
            ) : (
              <SummaryRun command={command}>{(copy) => <>Run {copy} in your agent.</>}</SummaryRun>
            )}
          </Banner>
        )
      )}
      {summary && summary.concerns.length > 0 && <Concerns unit={unit} />}
      {summary && summary.changes.length > 0 && <Changes changes={summary.changes} onHover={setHoveredCite} />}
      <Drawings unitId={unit.id} />
      {summary && summary.breaks.length > 0 && <Breaks unit={unit} />}
      <CodeCard
        status={fileStatus(unit.status)}
        path={unit.displayFile}
        scope={unitLabel(unit)}
        added={shown.changedLines.length}
        removed={removedCount(shown.removals)}
        tag={unit.formattingOnly ? 'formatting only' : undefined}
        part='unit-card'
        className=''
        ruler={<UnitRuler unit={unit} />}
        action={
          inCodeView && (
            <Button variant='ghost' size='sm' id='open-in-code' shortcut='o' onClick={() => openUnitInCode(unit)}>
              Open in Code <ArrowUpRight size={12} />
            </Button>
          )
        }
      >
        <UnitCode unit={unit} hoveredCite={hoveredCite} />
      </CodeCard>
    </div>
  );
}
