import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Check, GitBranch, GitPullRequest, Sparkles } from 'lucide-react';
import type { IntegrationInfo } from '../../../shared/api.ts';
import { integrationNeedsYou } from '../../../shared/setup.ts';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Card } from '@quiver/ui/Card.tsx';
import { ROW } from './const.ts';

// by what lens uses it for: the app names no integration
const ICONS: Record<IntegrationInfo['kind'], ReactNode> = {
  git: <GitBranch size={16} />,
  agent: <Sparkles size={16} />,
  prs: <GitPullRequest size={16} />,
};

/**
 * An outside tool lens uses, and whether it's ready. Its words come from `lens info --integrations`;
 * the app knows no integration of its own. Nothing to install here: getting it is the tool's own
 * step, and the section's Check again looks again. A required one that's missing (git) is an error.
 */
export function IntegrationCard({ integration }: { integration: IntegrationInfo }) {
  const needed = integrationNeedsYou(integration);
  const error = needed && integration.required;
  const ready = integration.state === 'ready';
  return (
    <Card
      role='listitem'
      className={clsx(
        ROW,
        error ? 'ring-tone-line [--tone:var(--destructive)]' : needed && 'ring-tone-line [--tone:var(--risk)]',
      )}
      id={'setup-' + integration.id}
      data-part='integration'
      data-state={integration.state}
      data-needed={needed || undefined}
    >
      {ICONS[integration.kind]}
      <span className='grid min-w-0 gap-1'>
        <span className='flex items-center gap-2 leading-[1.4] font-semibold'>
          {ready && !integration.required && <span data-part='ready-dot' className='dot pulse [--dot:var(--add)]' />}
          {needed && <span className={clsx('dot', error ? '[--dot:var(--destructive)]' : '[--dot:var(--risk)]')} />}
          {integration.name}
        </span>
        <span className='text-xs leading-[1.55] [overflow-wrap:anywhere] text-muted-foreground [&_code]:text-foreground'>
          {integration.says}
        </span>
        {integration.loginCommand && (
          <span className='w-fit'>
            <CopyCommand command={integration.loginCommand} />
          </span>
        )}
        {integration.found && (
          <span className='mt-1 text-xs/[1.5] [overflow-wrap:anywhere] text-faint'>
            <code>{integration.found}</code>
          </span>
        )}
      </span>
      <span className='flex items-center gap-3 self-center'>
        {ready && integration.label && (
          <span className='inline-flex items-center gap-1 text-xs whitespace-nowrap text-add'>
            <Check size={13} />
            {integration.label}
          </span>
        )}
        {needed && integration.label && (
          <span
            data-part='setup-state'
            className={clsx('text-xs whitespace-nowrap', error ? 'text-destructive' : 'text-risk')}
          >
            {integration.label}
          </span>
        )}
      </span>
    </Card>
  );
}
