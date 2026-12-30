// The bar over the repository: sprig's wordmark (the tab says the repository and branch), Pull and
// Push for HEAD (with their counts, disabled at 0), New branch; at the right, gh's state when it's in the
// way, when the last fetch was (a click fetches), the code theme and the detail panel.

import { ArrowDown, ArrowUp, GitBranchPlus, PanelRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Wordmark } from '../../ui/Wordmark.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { ThemeMenu } from '@quiver/ui/ThemeMenu.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { ask, fetchNow, openSettings, pull, push, toggleDetail, useBusy } from '../actions.ts';
import { call } from '../bridge.ts';
import { agoMs, pushInfo } from '../format.ts';
import { useFront, useStore } from '../store.ts';
import { TOOLBAR } from './look.ts';

/** A count on a toolbar button: what there is to pull or push */
const COUNT = 'text-xs text-muted-foreground tabular-nums';
/** The toolbar's quiet facts at its right (gh's state, the last fetch): a ghost button in the facts' own size */
const FACT = 'gap-2 text-xs font-normal text-muted-foreground';

export function Toolbar() {
  const { snapshot } = useFront();
  const detailOpen = useStore((state) => state.panes.detailOpen);
  const app = useStore((state) => state.app);
  const headName = snapshot?.head ?? '';
  const pulling = useBusy('pull:' + headName);
  const pushing = useBusy('push:' + headName);
  if (!snapshot) return null;
  const head = snapshot.branches.find((branch) => branch.head) ?? null;
  const behind = head?.upstream ? head.behind : 0;
  const { publish, ahead, can } = head ? pushInfo(head, snapshot.hasOrigin) : { publish: false, ahead: 0, can: false };
  const busy = snapshot.operation !== null;
  return (
    <div className={TOOLBAR} data-part='toolbar'>
      <Wordmark className='mr-2' />
      <Button
        size='sm'
        busy={pulling}
        disabled={!head || behind === 0 || busy}
        onClick={() => head && void pull(head.name)}
        tip={head?.upstream ? `Pull ${head.upstream} into ${head.name}` : 'Nothing to pull: no upstream'}
      >
        <ArrowDown size={14} /> Pull <span className={COUNT}>{behind}</span>
      </Button>
      <Button
        size='sm'
        busy={pushing}
        disabled={!can || busy}
        onClick={() => head && void push(head.name)}
        tip={
          publish
            ? `Publish ${head?.name} to origin`
            : head?.upstream
              ? `Push ${head.name} to ${head.upstream}`
              : 'Nothing to push'
        }
      >
        <ArrowUp size={14} /> {publish ? 'Publish' : 'Push'} {!publish && <span className={COUNT}>{ahead}</span>}
      </Button>
      <Button
        size='sm'
        variant='ghost'
        onClick={() =>
          ask({
            kind: 'new-branch',
            from: head?.name ?? snapshot.headSha,
            label: head?.name ?? snapshot.headSha.slice(0, 7),
          })
        }
        tip='New branch from HEAD'
      >
        <GitBranchPlus size={14} /> Branch
      </Button>
      <span className='min-w-0 flex-1' />
      <span className='inline-flex items-center gap-2 text-xs text-muted-foreground'>
        <GhState />
        <FetchState />
      </span>
      {app && (
        <ThemeMenu
          theme={app.settings.theme}
          themes={app.themes}
          onPick={(name) => void call('app:setSetting', 'theme', name)}
        />
      )}
      <IconButton
        label={detailOpen ? 'Hide detail panel' : 'Show detail panel'}
        shortcut='⌘I'
        tipSide='end'
        onClick={toggleDetail}
      >
        <PanelRight size={14} />
      </IconButton>
    </div>
  );
}

/**
 * gh, only when it's in the way: missing or signed out on a GitHub repository (not when it's turned off,
 * or the repository isn't on GitHub). A click opens Settings on Integrations, which says how to fix it.
 */
function GhState() {
  const { snapshot } = useFront();
  if (snapshot?.gh !== 'missing' && snapshot?.gh !== 'logged-out') return null;
  const missing = snapshot.gh === 'missing';
  const tip = missing
    ? "gh isn't installed, so no PRs or avatars: brew install gh"
    : "gh isn't signed in, so no PRs or avatars: gh auth login";
  return (
    <>
      <Button
        variant='ghost'
        size='xs'
        className={FACT}
        data-part='gh-state'
        {...tipAttrs(tip)}
        onClick={() => openSettings('integrations')}
      >
        <span className='dot [--dot:var(--risk)]' />
        {missing ? 'gh not installed' : 'gh signed out'}
      </Button>
      <span className='h-[14px] w-px bg-border' />
    </>
  );
}

/** A fetch shorter than this only pulses its dot: the words don't change and change back */
const FETCH_SLOW_MS = 1000;

/** Whether `on` has held for FETCH_SLOW_MS */
function useSlow(on: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!on) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), FETCH_SLOW_MS);
    return () => clearTimeout(timer);
  }, [on]);
  return on && slow;
}

/** When the last fetch was, with a live dot; a click fetches. */
export function FetchState() {
  const { snapshot } = useFront();
  const app = useStore((state) => state.app);
  useTick(15_000);
  const slow = useSlow(!!snapshot?.fetching);
  if (!snapshot || !app) return null;
  if (!snapshot.hasOrigin) return <span className='px-2'>no origin</span>;
  const minutes = app.repoSettings?.fetchMinutes ?? app.settings.fetchMinutes;
  const every = minutes ? `fetches every ${minutes} min while this tab is on screen` : 'auto-fetch is off';
  const fetched = snapshot.fetchError ? 'fetch failed' : `fetched ${agoMs(snapshot.fetchedAt)}`;
  return (
    <Button
      variant='ghost'
      size='xs'
      className={FACT}
      data-part='fetch-state'
      data-fetching={snapshot.fetching || undefined}
      // not `disabled`: it would dim for every quick fetch
      aria-disabled={snapshot.fetching}
      {...tipAttrs(snapshot.fetchError ?? every[0]!.toUpperCase() + every.slice(1))}
      onClick={() => snapshot.fetching || void fetchNow()}
    >
      <span
        className={cn(
          'dot',
          snapshot.fetching && 'pulse',
          snapshot.fetchError ? '[--dot:var(--del)]' : minutes ? '[--dot:var(--add)]' : '[--dot:var(--faint)]',
        )}
      />
      {/* the words it had keep their width while it says it's fetching, so nothing beside it moves */}
      <span
        className='inline-grid justify-items-start after:invisible after:h-0 after:overflow-hidden after:content-[attr(data-room)]'
        data-room={fetched}
      >
        {slow ? 'fetching…' : fetched}
      </span>
    </Button>
  );
}

/** Redraws every `ms`: relative times stay true. */
export function useTick(ms: number) {
  const [, set] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(timer);
  }, [ms]);
}
