// Settings, opened from the gear (⌘,): the app's (General, Integrations, Updates) and the front
// tab's repository (its folder, what branches are compared with, what counts as merged, protected
// branches, its own fetch interval, Forget). Each row: its name and hint on the left, its control
// on the right. Every change saves at once. The theme is the toolbar's swatch.

import { Check, ChevronDown, FolderOpen, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { textParts, updateText } from '@quiver/update';
import type { AppState } from '../../shared/contract.ts';
import { APP } from '../../shared/release.ts';
import {
  CODE_SIZES,
  CODE_SIZE_TEXT,
  DEFAULT_SETTINGS,
  EDITOR_IDS,
  EDITOR_NAMES,
  FETCH_CHOICES,
  UI_ZOOMS,
} from '../../shared/settings.ts';
import { stepIn } from '@quiver/ui/zoom.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { ChipSelect } from '@quiver/ui/ChipSelect.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { ListRow } from '@quiver/ui/ListRow.tsx';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { MenuItem, MenuPanel, placeUnder } from '@quiver/ui/Menu.tsx';
import { Segmented } from '@quiver/ui/Segmented.tsx';
import { SettingRow } from '@quiver/ui/SettingRow.tsx';
import { Stepper } from '@quiver/ui/Stepper.tsx';
import { Switch } from '@quiver/ui/Switch.tsx';
import { confirm } from '../actions.ts';
import { call } from '../bridge.ts';
import { tilde } from '../format.ts';
import { getState, update, useFront, useStore, type SettingsPage } from '../store.ts';

/** A group's name in the nav: the eyebrow's capitals, in the text's colour */
const GROUP = 'eyebrow px-2 pt-5 pb-2 text-2xs text-text';
/** A page's title */
const TITLE = 'mt-0 mb-4 text-xl';

const fetchLabel = (minutes: number) => (minutes ? `${minutes} min` : 'Off');

export function Settings() {
  const app = useStore((state) => state.app);
  const { snapshot } = useFront();
  const [page, setPage] = useState<SettingsPage>(() => getState().settingsPage ?? (snapshot ? 'repo' : 'general'));
  // taken: the next time Settings opens, it's on its usual first page
  useEffect(() => {
    if (getState().settingsPage) update({ settingsPage: null });
  }, []);
  if (!app) return null;
  const nav = (value: SettingsPage, label: string) => (
    <ListRow
      selected={page === value}
      data-part='settings-nav'
      className='px-4 py-1 text-sm'
      onClick={() => setPage(value)}
    >
      {label}
    </ListRow>
  );
  return (
    <div className='flex min-h-0 flex-1' data-part='settings'>
      <nav className='flex w-[200px] flex-none flex-col gap-1 border-r border-line bg-surface px-2 py-3'>
        <div className={cn(GROUP, 'pt-1')}>App</div>
        {nav('general', 'General')}
        {nav('integrations', 'Integrations')}
        {nav('updates', 'Updates')}
        {snapshot && (
          <>
            <div className={GROUP}>This repository</div>
            {nav('repo', snapshot.name)}
          </>
        )}
      </nav>
      <div className='min-w-0 flex-1 overflow-y-auto px-6 py-5'>
        {page === 'general' && <General app={app} />}
        {page === 'integrations' && <Integrations app={app} />}
        {page === 'updates' && <Updates app={app} />}
        {page === 'repo' && snapshot && <RepoPage app={app} />}
      </div>
    </div>
  );
}

const set = (key: string, value: unknown) => void call('app:setSetting', key, value);

// a settings page is wider than a dialog: roomier rows, at most so wide, controls one under another
const ROW = 'max-w-[820px] gap-6 py-3 text-sm [&>[data-part=setting-controls]]:max-w-[340px]';

function Row({ label, hint, children }: { label: string; hint?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <SettingRow label={label} hint={hint} stack className={ROW}>
      {children}
    </SettingRow>
  );
}

/** This repository's local branches, for the chip fields' suggestions; none on Start. */
function useLocals(): string[] {
  const { snapshot } = useFront();
  return snapshot?.branches.map((branch) => branch.name) ?? [];
}

/** A size among `steps`, on @quiver/ui's Stepper: a click on the value goes back to `home`. */
function SizeStepper({
  label,
  steps,
  value,
  home,
  homeLabel,
  show,
  onChange,
}: {
  label: string;
  steps: readonly number[];
  value: number;
  /** Where a click on the value goes back to */
  home: number;
  homeLabel: string;
  show: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <Stepper
      label={label}
      value={show(value)}
      lessLabel='Smaller'
      moreLabel='Bigger'
      atMin={value === steps[0]}
      atMax={value === steps[steps.length - 1]}
      onStep={(by) => onChange(stepIn(steps, value, by, home))}
      home={{ label: homeLabel, onClick: () => onChange(home) }}
    />
  );
}

function General({ app }: { app: AppState }) {
  const { settings } = app;
  const locals = useLocals();
  return (
    <>
      <h2 className={TITLE}>General</h2>
      <Row label='Text size' hint='The whole window.'>
        <SizeStepper
          label='Text size'
          steps={UI_ZOOMS}
          value={settings.uiZoom}
          home={DEFAULT_SETTINGS.uiZoom}
          homeLabel='Back to 100%'
          show={(zoom) => `${zoom}%`}
          onChange={(zoom) => set('uiZoom', zoom)}
        />
      </Row>
      <Row label='Code size' hint='The diffs.'>
        <SizeStepper
          label='Code size'
          steps={CODE_SIZES}
          value={settings.codeSize ?? CODE_SIZE_TEXT}
          home={CODE_SIZE_TEXT}
          homeLabel='Same as the text'
          show={(size) => (size === CODE_SIZE_TEXT ? 'Same as text' : `${size}px`)}
          onChange={(size) => set('codeSize', size === CODE_SIZE_TEXT ? null : size)}
        />
      </Row>
      <Row label='Editor' hint='For Open in editor.'>
        <Segmented
          label='Editor'
          options={EDITOR_IDS.map((id) => ({ value: id, label: EDITOR_NAMES[id] }))}
          value={settings.editor}
          onChange={(value) => set('editor', value)}
        />
      </Row>
      <Row label='Auto-fetch' hint='The front tab only.'>
        <Segmented
          label='Auto-fetch'
          options={FETCH_CHOICES.map((minutes) => ({ value: minutes, label: fetchLabel(minutes) }))}
          value={settings.fetchMinutes}
          onChange={(value) => set('fetchMinutes', value)}
        />
      </Row>
      <Row label='Keyboard shortcuts'>
        <Button size='sm' onClick={() => update({ keysOpen: true })}>
          Show
        </Button>
      </Row>
      <Row label='Protected branches' hint='Never offered by the cleanups, never deleted on origin.'>
        <ChipSelect
          label='Protected branches'
          values={settings.protectedBranches}
          onChange={(names) => set('protectedBranches', names)}
          options={locals}
          placeholder='add a branch'
        />
      </Row>
    </>
  );
}

function Integrations({ app }: { app: AppState }) {
  const { gh, git, settings } = app;
  const where = [gh.path, gh.version].filter(Boolean).join(' · ');
  const ghLine =
    gh.kind === 'ok'
      ? `Signed in as ${gh.login ?? '?'}${where ? ` · ${where}` : ''}`
      : gh.kind === 'off'
        ? 'Off'
        : gh.kind === 'logged-out'
          ? `Installed, not signed in${where ? ` · ${where}` : ''}`
          : gh.kind === 'not-github'
            ? `This repository isn't on GitHub${where ? ` · ${where}` : ''}`
            : 'Not found';
  const command = !settings.useGh
    ? null
    : gh.kind === 'missing'
      ? 'brew install gh'
      : gh.kind === 'logged-out'
        ? 'gh auth login'
        : null;
  return (
    <>
      <h2 className={TITLE}>Integrations</h2>
      <Row
        label='git'
        hint={
          git.path ? (
            [git.path, git.version].filter(Boolean).join(' · ')
          ) : (
            <>
              sprig needs git: <CopyCommand command='xcode-select --install' />
            </>
          )
        }
      >
        {git.path ? (
          <span className='inline-flex items-center gap-1 text-sm'>
            <Check size={13} className='text-add' /> Found
          </span>
        ) : (
          <span className='inline-flex items-center gap-1 text-sm'>
            <X size={13} className='text-danger' /> Not found
          </span>
        )}
      </Row>
      <Row
        label='GitHub CLI (gh)'
        hint={
          <>
            <span className='block'>
              {gh.kind === 'ok' && <Check size={12} className='mr-1 inline text-add' />}
              {ghLine}
            </span>
            {command && (
              <span className='mt-1 flex flex-wrap items-center gap-2'>
                <CopyCommand command={command} />
                <Button size='xs' onClick={() => void call('app:recheckGh')}>
                  Check again
                </Button>
              </span>
            )}
            <span className='mt-1 block'>PRs and avatars. Read-only.</span>
          </>
        }
      >
        <Switch checked={settings.useGh} onChange={(value) => set('useGh', value)}>
          Use gh
        </Switch>
      </Row>
    </>
  );
}

function Updates({ app }: { app: AppState }) {
  const { update, settings } = app;
  const text = updateText(update, {
    app: APP.name,
    version: app.version,
    checkedAt: app.updateCheckedAt,
    daily: settings.dailyUpdateCheck,
  });
  return (
    <>
      <h2 className={TITLE}>Updates</h2>
      <Row
        label={text.title}
        hint={
          <span data-part='update-line' className={update.kind === 'failed' ? 'text-danger' : undefined}>
            {textParts(text.line).map((part, index) =>
              part.code ? (
                <code key={index} className='text-text'>
                  {part.text}
                </code>
              ) : (
                part.text
              ),
            )}
          </span>
        }
      >
        {text.command && <CopyCommand command={text.command} />}
        {text.busy ? (
          <Button size='sm' busy>
            {text.busy}
          </Button>
        ) : text.action ? (
          <Button
            size='sm'
            variant={text.action.kind === 'apply' ? 'primary' : undefined}
            onClick={() => void call(text.action?.kind === 'apply' ? 'app:applyUpdate' : 'app:checkUpdate')}
          >
            {text.action.label}
          </Button>
        ) : null}
      </Row>
      <Row label='Check daily' hint='From GitHub releases.'>
        <Switch
          checked={settings.dailyUpdateCheck}
          onChange={(value) => set('dailyUpdateCheck', value)}
          label='Check daily'
        />
      </Row>
      <Row label="What's new">
        <Button size='sm' onClick={() => void call('app:openReleaseNotes')}>
          Open
        </Button>
      </Row>
    </>
  );
}

function RepoPage({ app }: { app: AppState }) {
  const { active, snapshot } = useFront();
  const locals = useLocals();
  const repo = app.repoSettings;
  if (!snapshot || !repo || active === null) return null;
  const setRepo = (key: string, value: unknown) => void call('app:setRepoSetting', active, key, value);
  const def = snapshot.defaultBranch ?? 'main';
  const appProtected = app.settings.protectedBranches.join(', ');
  return (
    <>
      <h2 className={TITLE}>{snapshot.name}</h2>
      <Row label='Folder'>
        <TextLink
          quiet
          icon={null}
          data-part='folder'
          className='max-w-[340px] gap-2 font-mono text-sm text-muted not-disabled:hover:text-text'
          onClick={() => void call('repo:reveal', active, null)}
        >
          <FolderOpen size={13} className='flex-none' />
          <span className='truncate'>{tilde(snapshot.root, homeOf(snapshot.root))}</span>
        </TextLink>
      </Row>
      <Row label='Compare with' hint="Or a PR's target.">
        <BranchPicker
          label='Compare with'
          value={repo.compareWith}
          fallback={`origin/${def}`}
          choices={locals.filter((name) => name !== def)}
          onPick={(name) => setRepo('compareWith', name)}
        />
      </Row>
      <Row label='Merged into' hint='What counts as merged.'>
        <ChipSelect
          label='Merged into'
          values={repo.mergedInto.filter((name) => name !== def)}
          onChange={(names) => setRepo('mergedInto', names)}
          options={locals}
          fixed={{ name: def, note: 'default' }}
          placeholder='add a branch'
        />
      </Row>
      <Row label='Also protected here' hint={appProtected ? `Besides ${appProtected}.` : undefined}>
        <ChipSelect
          label='Also protected here'
          values={repo.protectedBranches}
          onChange={(names) => setRepo('protectedBranches', names)}
          options={locals}
          placeholder='add a branch'
        />
      </Row>
      <Row label='Auto-fetch' hint={`Instead of the app's ${fetchLabel(app.settings.fetchMinutes)}.`}>
        <Segmented
          label='Auto-fetch for this repository'
          options={[
            { value: -1, label: "App's" },
            ...FETCH_CHOICES.map((minutes) => ({ value: minutes as number, label: fetchLabel(minutes) })),
          ]}
          value={repo.fetchMinutes ?? -1}
          onChange={(value) => setRepo('fetchMinutes', value === -1 ? null : value)}
        />
      </Row>
      <Row label='Forget' hint="The repository isn't touched.">
        <Button
          size='sm'
          variant='danger'
          onClick={() =>
            confirm({
              title: `Forget ${snapshot.name}?`,
              body: "The repository isn't touched.",
              go: 'Forget',
              run: async () => {
                await call('app:forgetRepo', active);
              },
            })
          }
        >
          Forget this repository…
        </Button>
      </Row>
    </>
  );
}

/** A plain button showing the pick, and sprig's menu under it: origin's default (null) first, then the local branches. */
function BranchPicker({
  label,
  value,
  fallback,
  choices,
  onPick,
}: {
  label: string;
  value: string | null;
  /** What null stands for */
  fallback: string;
  choices: string[];
  onPick: (name: string | null) => void;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const item = (name: string | null) => (
    <MenuItem
      key={name ?? ''}
      icon={<Check size={14} className={value === name ? undefined : 'invisible'} />}
      onSelect={() => onPick(name)}
    >
      <span className='font-mono text-sm'>{name ?? fallback}</span>
      {name === null && <span className='text-xs text-muted'> origin's default</span>}
    </MenuItem>
  );
  return (
    <>
      <Button
        size='sm'
        aria-label={label}
        popoverTarget={id}
        onClick={(event) => placeUnder(menu.current, event.currentTarget, 'end')}
      >
        <span className='font-mono'>{value ?? fallback}</span>
        <ChevronDown size={13} className='text-muted' />
      </Button>
      <MenuPanel id={id} panelRef={menu}>
        {item(null)}
        {choices.map(item)}
      </MenuPanel>
    </>
  );
}

/** The home folder a path is under, read from the path itself (the page has no Node to ask) */
const homeOf = (path: string) => /^\/(?:Users|home)\/[^/]+/.exec(path)?.[0] ?? null;
