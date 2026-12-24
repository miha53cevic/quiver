// ⋯ → Integrations…: what floorplan works with on this Mac. The agent skills first: the /floorplan skill's state in
// the agents' skills folders (cli/skill.ts), with Install or Update only while it's missing or out of date; there's no
// Uninstall (`floorplan uninstall` removes it), and a checkout's link, or a run from a checkout, gets no button. Then
// Whisper: its setup as three numbered steps (install whisper.cpp, download a model, your words), each folding to one
// line once it's done. Whisper's card folds to its header: folded when opened from the menu, open when the mic sent the
// reader here to set voice up. While a step waits on the terminal (Watching), it asks again every 2 s and when the
// window comes back, so it moves on by itself. A download shows its progress in the terminal; the dialog only sees the
// model once its `.bin` is there.
import { AudioLines, Check, ChevronDown, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@quiver/ui/Button.tsx';
import { Choice } from '@quiver/ui/Choice.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { TextArea } from '@quiver/ui/TextArea.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { Modal } from '@quiver/ui/Modal.tsx';
import type { SkillStatus, WhisperStatus } from '../../shared/types.ts';
import {
  BREW_COMMAND,
  buildPrompt,
  isOtherModel,
  knownModel,
  megabytes,
  modelCommand,
  PROMPT_BUDGET,
  WHISPER_MODELS,
  WHISPER_REPO,
  wordsOfText,
} from '../../shared/voice.ts';
import { saveSettings } from '../actions.ts';
import { getState, usePlanner } from '../store.ts';
import { closeIntegrations, installAgentSkills, loadIntegrations, pickModel, skillNeedsYou } from '../voice/actions.ts';
import { MicButton, Notice } from './Dock/Voice.tsx';

/** How often a step waiting on the terminal asks again */
const POLL_MS = 2000;

export function IntegrationsDialog() {
  const open = usePlanner((state) => state.integrationsOpen);
  const ready = usePlanner((state) => state.whisper?.state === 'ready');
  return (
    <Modal
      open={open}
      onClose={closeIntegrations}
      part='integrations'
      width='md'
      title='Integrations'
      description='What floorplan works with on this Mac. Nothing leaves it.'
      footer={
        <>
          <span className='min-w-0 flex-1 text-xs text-faint'>
            {ready ? 'Saved as you go.' : 'You can close this and come back: it picks up where you are.'}
          </span>
          <Button data-part='integrations-done' variant='primary' onClick={closeIntegrations}>
            Done
          </Button>
        </>
      }
    >
      <Body />
    </Modal>
  );
}

/** Mounted only while the dialog is open */
function Body() {
  return (
    <div className='flex flex-col gap-3 py-2'>
      <AgentSkills />
      <Whisper />
    </div>
  );
}

const SKILL_LINE: Record<SkillStatus['state'], string> = {
  installed: '/floorplan in your coding agent.',
  stale: 'Older than this floorplan, or missing from one folder.',
  missing: 'Not installed: your agent has no /floorplan.',
  linked: 'Linked from a checkout.',
};

/** The /floorplan skill: its state, and Install or Update while there's something to do */
function AgentSkills() {
  const skill = usePlanner((state) => state.skill);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!skill) return null;
  const needed = skillNeedsYou(skill);
  const install = async () => {
    setBusy(true);
    setError(null);
    try {
      await installAgentSkills();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  };
  const [pill, tone] =
    skill.state === 'installed'
      ? ['Installed', 'var(--add)']
      : skill.state === 'stale'
        ? ['Out of date', 'var(--risk)']
        : skill.state === 'missing'
          ? ['Not installed', undefined]
          : ['Checkout', undefined];
  return (
    <section
      data-part='skill'
      data-state={skill.state}
      className='flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4'
    >
      <div className='flex w-full items-center gap-3'>
        <span className='inline-grid size-9 flex-none place-items-center rounded-md bg-muted text-primary'>
          <Sparkles size={18} />
        </span>
        <span className='flex min-w-0 flex-1 flex-col'>
          <span className='text-sm font-semibold'>Agent skills</span>
          <span className='text-xs text-muted-foreground'>{SKILL_LINE[skill.state]}</span>
          <span className='text-xs [overflow-wrap:anywhere] text-faint'>{skill.where.join(' · ')}</span>
        </span>
        <Tag
          data-part='skill-state'
          color={tone}
          icon={skill.state === 'installed' ? <Check size={12} /> : undefined}
          className='whitespace-nowrap'
        >
          {pill}
        </Tag>
        {needed && (
          <Button data-part='skill-install' size='sm' variant='primary' disabled={busy} onClick={() => void install()}>
            {skill.state === 'stale' ? 'Update' : 'Install'}
          </Button>
        )}
      </div>
      {skill.fromCheckout && skill.state !== 'linked' && skill.state !== 'installed' && (
        <span className='flex flex-col gap-1 text-xs text-muted-foreground'>
          From a checkout, link it instead:
          <CopyCommand block command='bun run install-local' />
        </span>
      )}
      {error && (
        <span data-part='skill-error' className='text-xs text-risk'>
          {error}
        </span>
      )}
    </section>
  );
}

type StepState = 'done' | 'current' | 'todo';

/** One step: a marker on the line, its title, and its one-line summary or, while it's the current one, its body */
function Step({
  n,
  state,
  title,
  summary,
  action,
  last,
  children,
}: {
  n: number;
  state: StepState;
  title: string;
  summary?: ReactNode;
  action?: ReactNode;
  last?: boolean;
  children?: ReactNode;
}) {
  return (
    <li data-step={n} data-state={state} className='grid grid-cols-[24px_minmax(0,1fr)] gap-x-3'>
      <span className='flex flex-col items-center'>
        <span
          className={cn(
            'inline-grid size-6 flex-none place-items-center rounded-full text-xs font-semibold motion-colors',
            state === 'done' && 'bg-primary text-primary-foreground',
            state === 'current' && 'border-2 border-primary text-primary',
            state === 'todo' && 'border border-input text-faint',
          )}
        >
          {state === 'done' ? <Check size={14} strokeWidth={3} /> : n}
        </span>
        {!last && <span className={cn('my-1 w-px flex-1', state === 'done' ? 'bg-primary' : 'bg-border')} />}
      </span>
      <div className={cn('flex min-w-0 flex-col gap-3', !last && 'pb-5')}>
        <div className='flex min-h-6 items-center gap-2'>
          <span className={cn('flex-1 text-sm font-semibold', state === 'todo' && 'text-faint')}>{title}</span>
          {action}
        </div>
        {summary && state !== 'current' && <div className='-mt-2 text-xs text-muted-foreground'>{summary}</div>}
        {state === 'current' && children}
      </div>
    </li>
  );
}

/** A step waiting on the terminal: what for, and that it notices by itself */
function Watching({ what }: { what: string }) {
  const [checking, setChecking] = useState(false);
  // look again now and then, and as soon as the reader comes back to this window
  useEffect(() => {
    const timer = setInterval(() => void loadIntegrations(), POLL_MS);
    const back = () => void loadIntegrations();
    window.addEventListener('focus', back);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', back);
    };
  }, []);
  return (
    <div
      data-part='whisper-waiting'
      className='flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground'
    >
      <Loader2 size={14} className='flex-none animate-spin' />
      <span className='min-w-0 flex-1'>Waiting for {what}. This updates by itself when it's there.</span>
      <Button
        size='xs'
        variant='ghost'
        data-part='whisper-check'
        disabled={checking}
        onClick={async () => {
          setChecking(true);
          await loadIntegrations();
          setChecking(false);
        }}
      >
        Check now
      </Button>
    </div>
  );
}

function Whisper() {
  const whisper = usePlanner((state) => state.whisper);
  // mounted with the dialog: folded unless the mic sent the reader here to set voice up
  const [open, setOpen] = useState(() => getState().integrationsFocus === 'whisper');
  const [changing, setChanging] = useState(false);
  const state = whisper?.state;
  const ready = state === 'ready';
  const step1: StepState = state === 'missing' ? 'current' : 'done';
  const step2: StepState = state === 'missing' ? 'todo' : ready && !changing ? 'done' : 'current';
  const step3: StepState = ready ? 'current' : 'todo';
  const [pill, tone] = !whisper
    ? ['Checking…', undefined]
    : ready
      ? ['Ready', 'var(--add)']
      : state === 'missing'
        ? ['Step 1 of 3', undefined]
        : ['Step 2 of 3', undefined];
  const installed = whisper?.models.find((model) => model.file === whisper.model);
  return (
    <section data-part='whisper' data-state={state} className='flex flex-col rounded-xl border border-border bg-card'>
      {/* a bare button: the card's own header opens it (an icon tile, two lines, its state, the chevron at the end);
          Disclosure is a row with its chevron first */}
      <button
        type='button'
        data-part='whisper-toggle'
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          'flex w-full cursor-pointer items-center gap-3 rounded-xl px-5 py-4 text-left hover:bg-accent',
          open && 'rounded-b-none border-b border-border',
        )}
      >
        <span className='inline-grid size-9 flex-none place-items-center rounded-md bg-muted text-primary'>
          <AudioLines size={18} />
        </span>
        <span className='flex min-w-0 flex-1 flex-col'>
          <span className='text-sm font-semibold'>Whisper</span>
          <span className='text-xs text-muted-foreground'>Talk instead of type: the mic in the composer, or ⌘.</span>
        </span>
        <Tag
          data-part='whisper-state'
          color={tone}
          icon={ready ? <Check size={12} /> : undefined}
          className='whitespace-nowrap'
        >
          {pill}
        </Tag>
        <ChevronDown
          size={16}
          className={cn('flex-none text-muted-foreground [transition:transform_var(--motion)]', open && 'rotate-180')}
        />
      </button>

      {open && whisper && (
        <ol className='m-0 list-none px-5 py-5'>
          <Step
            n={1}
            state={step1}
            title='Install whisper.cpp'
            summary={
              <>
                whisper-cli{whisper.version ? ` ${whisper.version}` : ''}{' '}
                <span className='text-faint'>· {whisper.cli}</span>
              </>
            }
          >
            <span className='text-xs text-muted-foreground'>
              It runs the speech model on your Mac. Install it with Homebrew, in a terminal:
            </span>
            <CopyCommand block command={BREW_COMMAND} />
            <Watching what='whisper-cli' />
            <span className='text-xs text-faint'>No Homebrew? Get it at brew.sh first.</span>
          </Step>

          <Step
            n={2}
            state={step2}
            title='Download a model'
            summary={
              installed && (
                <>
                  {installed.file} <span className='text-faint'>· {megabytes(installed.bytes)}</span>
                </>
              )
            }
            action={
              ready && (
                <Button size='xs' variant='ghost' data-part='model-change' onClick={() => setChanging(!changing)}>
                  {changing ? 'Done' : 'Change'}
                </Button>
              )
            }
          >
            <Models whisper={whisper} />
          </Step>

          <Step n={3} state={step3} title='Your words' last summary='Teach it names and terms it would mishear.'>
            <Words />
            <TryIt />
          </Step>
        </ol>
      )}
    </section>
  );
}

/** Other model's radio value: any ggml file from the repository, typed in */
const OTHER = 'other';

/** The models to pick from: ours (whisper-models.json), any other .bin found in the folder, and Other model */
function Models({ whisper }: { whisper: WhisperStatus }) {
  const [picked, setPicked] = useState<string>(whisper.model ?? WHISPER_MODELS[0]!.file);
  const [other, setOther] = useState('');
  const have = (file: string) => whisper.models.find((model) => model.file === file);
  const others = whisper.models.filter((model) => !knownModel(model.file));
  const rows = [
    ...WHISPER_MODELS.map((model) => ({
      file: model.file,
      label: model.label,
      hint: model.hint,
      size: model.size,
      recommended: model.recommended === true,
    })),
    ...others.map((model) => ({
      file: model.file,
      label: model.file,
      hint: 'in your folder',
      size: megabytes(model.bytes),
      recommended: false,
    })),
  ];
  const current = whisper.model ?? picked;
  const typed = other.trim();
  // the file to get: the picked row's, or the one typed into Other model
  const file = picked === OTHER ? typed : picked;
  const pick = (next: string) => {
    setPicked(next);
    // one that's here is used at once; another shows how to get it
    if (have(next)) void pickModel(next);
  };
  return (
    <>
      <span className='text-xs text-muted-foreground'>
        Bigger is slower and better with accents. You can add another later.
      </span>
      <div
        className='flex flex-col overflow-hidden rounded-md border border-border'
        role='radiogroup'
        aria-label='Model'
      >
        {rows.map((row, index) => (
          <Choice
            key={row.file}
            type='radio'
            name='whisper-model'
            data-model={row.file}
            checked={(have(picked) ? current : picked) === row.file}
            onChange={() => pick(row.file)}
            className={cn('rounded-none', index > 0 && 'border-t border-border')}
            label={
              <>
                {row.label}
                {row.recommended && <Tag color='var(--primary)'>Recommended</Tag>}
              </>
            }
            hint={row.hint}
            meta={have(row.file) ? `Installed · ${megabytes(have(row.file)!.bytes)}` : row.size}
          />
        ))}
        <Choice
          type='radio'
          name='whisper-model'
          data-model={OTHER}
          checked={picked === OTHER}
          onChange={() => setPicked(OTHER)}
          className='rounded-none border-t border-border'
          label='Other model'
          hint='One not listed here, such as a newer one'
        />
      </div>
      {picked === OTHER && (
        <div className='flex flex-col gap-1'>
          <label htmlFor='whisper-other' className='text-xs text-muted-foreground'>
            Its file name from{' '}
            <TextLink onClick={() => window.open(`${WHISPER_REPO}/tree/main`, '_blank', 'noopener')}>
              huggingface.co/ggerganov/whisper.cpp
            </TextLink>{' '}
            (the ggml-….bin files):
          </label>
          <Field
            id='whisper-other'
            data-part='model-other'
            mono
            className='w-full'
            value={other}
            placeholder='ggml-large-v3.bin'
            onChange={(event) => setOther(event.target.value)}
          />
        </div>
      )}
      {have(file) ? (
        <span className='text-xs text-muted-foreground'>
          Using <span className='text-foreground'>{current}</span>.
        </span>
      ) : picked === OTHER && !isOtherModel(typed) ? (
        typed && (
          <span className='text-xs text-muted-foreground'>A model's file name starts with ggml- and ends in .bin.</span>
        )
      ) : (
        <>
          <span className='text-xs text-muted-foreground'>Run this to download it into {whisper.dir}:</span>
          <CopyCommand block wrap command={modelCommand(file)} />
          <Watching what='the model' />
        </>
      )}
    </>
  );
}

/** Saved this long after the last keystroke, and when the dialog closes */
const SAVE_AFTER_MS = 500;

function Words() {
  const [text, setText] = useState(() => getState().settings.voiceWords.join('\n'));
  const words = wordsOfText(text);
  const { used, tokens } = buildPrompt(words);
  const left = words.slice(used);
  const pending = useRef<string | null>(null);

  // saved as typed; whatever's still pending goes when the dialog closes
  useEffect(() => {
    if (pending.current === null) return;
    const timer = setTimeout(flush, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => () => flush(), []);
  function flush() {
    if (pending.current === null) return;
    const next = wordsOfText(pending.current);
    pending.current = null;
    void saveSettings({ voiceWords: next });
  }

  return (
    <div className='flex flex-col gap-2'>
      <label htmlFor='voice-words' className='text-xs text-muted-foreground'>
        Names, libraries and terms Whisper wouldn't know, one per line, spelled as they should come out. They go with
        every take; the top ones first.
      </label>
      <div className='rounded-md border border-input bg-card px-3 py-2 focus-within:border-ring'>
        <TextArea
          grow
          bare
          rows={5}
          id='voice-words'
          name='voice-words'
          placeholder={'Zustand\nuseEffect\nČević'}
          value={text}
          onChange={(event) => {
            pending.current = event.target.value;
            setText(event.target.value);
          }}
        />
      </div>
      <div className='flex items-center gap-3'>
        <div className='h-1 flex-1 overflow-hidden rounded-full bg-muted'>
          <div
            className={cn('h-full rounded-full', left.length ? 'bg-destructive' : 'bg-primary')}
            style={{ width: `${Math.min(100, (tokens / PROMPT_BUDGET) * 100)}%` }}
          />
        </div>
        <span
          data-part='words-count'
          className={cn('text-xs tabular-nums', left.length ? 'text-destructive' : 'text-muted-foreground')}
        >
          {words.length} {words.length === 1 ? 'word' : 'words'}
          {left.length > 0 && ` · Whisper won't see the last ${left.length}`}
        </span>
      </div>
      {left.length > 0 && (
        <span data-part='words-left' className='text-xs text-muted-foreground'>
          Not heard: {left.slice(0, 6).join(', ')}
          {left.length > 6 ? '…' : ''}. Move the ones that matter up.
        </span>
      )}
    </div>
  );
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Try it: a take whose text shows here, with the reader's words marked; the composer's own mic and microphone menu */
function TryIt() {
  const voice = usePlanner((state) => (state.voice.target === 'try' ? state.voice : null));
  const result = usePlanner((state) => state.tryResult);
  const words = usePlanner((state) => state.settings.voiceWords);
  const model = usePlanner((state) => state.whisper?.model);
  const device = usePlanner((state) => {
    const { deviceId } = state.voice;
    if (!deviceId) return state.defaultMic || 'the system default';
    return state.mics.find((mic) => mic.id === deviceId)?.label || 'the picked microphone';
  });
  const phase = voice?.phase ?? 'idle';
  const known = words.length
    ? new RegExp(`(?<![\\p{L}\\p{N}])(${words.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'giu')
    : null;
  const parts = result ? (known ? result.text.split(known) : [result.text]) : [];
  const heard = parts.filter((_, index) => index % 2 === 1).length;
  return (
    <div data-part='try' className='flex flex-col gap-2 rounded-md border border-border p-3'>
      <div className='flex items-center gap-3'>
        <span className='min-w-0 flex-1 text-xs'>
          <span className='font-semibold'>Try it</span>
          <span className='text-muted-foreground'>
            {phase === 'recording'
              ? ` · recording from ${device}…`
              : phase === 'starting'
                ? ' · waiting for the microphone…'
                : phase === 'transcribing'
                  ? ' · transcribing…'
                  : ` · say a sentence with one of your words (${device})`}
          </span>
        </span>
        {phase === 'recording' && <span className='dot pulse [--dot:var(--destructive)]' />}
        <MicButton target='try' />
      </div>
      {phase === 'idle' && voice?.notice && <Notice />}
      {result && phase === 'idle' && (
        <span data-part='try-result' className='rounded-sm bg-muted px-3 py-2 text-xs'>
          “
          {parts.map((part, index) =>
            index % 2 === 1 ? (
              <mark key={index} className='rounded-xs bg-tone-tint-strong [--tone:var(--add)] px-1 text-foreground'>
                {part}
              </mark>
            ) : (
              part
            ),
          )}
          ”
          <span className='block pt-1 text-xs text-muted-foreground'>
            {(result.ms / 1000).toFixed(1)} s{model ? ` · ${model}` : ''}
            {words.length > 0 && (heard ? ' · your words were heard' : ' · none of your words in it')}
          </span>
          {result.unsure.length > 0 && (
            <span data-part='try-unsure' className='block text-xs text-muted-foreground'>
              Not sure of: {result.unsure.map((word) => `“${word}”`).join(', ')}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
