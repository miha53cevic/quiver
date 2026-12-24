// The scales and colors pages are drawn in: Tailwind's own steps (type, space, radius, shadows, layers), which
// shadcn's components are drawn at, and tokens.css's colors under shadcn's names. The colors are closed: a color
// with no token is a new token, not a value in a class.
import type { CSSProperties } from 'react';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { Panel, Specimen } from '../../Specimen.tsx';

const TEXT_STEPS = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl'];
const SPACE_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const RADII = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
// a control's size prop, as shadcn's Nova draws it
const HEIGHTS = [
  ['h-6', 'xs'],
  ['h-7', 'sm'],
  ['h-8', 'md (default)'],
  ['h-9', 'lg'],
];
const SURFACES = ['background', 'card', 'popover', 'muted', 'secondary', 'accent', 'scrim'];
const INKS = ['foreground', 'muted-foreground', 'faint', 'border', 'input', 'primary', 'primary-foreground', 'ring'];
const SIGNALS = ['add', 'mod', 'del', 'ren', 'destructive', 'risk', 'bug', 'question', 'breaks'];
const DIFF = ['add-bg', 'del-bg', 'diff-add-line', 'diff-del-line', 'diff-add-text', 'diff-del-text'];
const TINTS = ['tint', 'tint-strong', 'tint-line', 'tint-line-strong'];
const LAYERS = [
  ['z-10', 'a sticky header'],
  ['z-50', "a popup, a dialog, a tooltip (Base UI's)"],
];

/** A token's name, as the code writes it */
const Name = ({ children }: { children: string }) => <span className='font-mono text-xs text-faint'>{children}</span>;

function ColorChip({ name }: { name: string }) {
  return (
    <span data-part='color-chip' className='inline-flex w-[132px] items-center gap-2'>
      <i className='size-6 flex-none rounded-sm border border-input' style={{ background: `var(--${name})` }} />
      <Name>{name}</Name>
    </span>
  );
}

export function TypeScale() {
  return (
    <Panel className='items-end'>
      {TEXT_STEPS.map((step) => (
        <Specimen key={step} label={'text-' + step}>
          <span style={{ fontSize: `var(--text-${step})` }}>Aa</span>
        </Specimen>
      ))}
      <Specimen label='text-code'>
        <code style={{ fontSize: 'var(--text-code)' }}>code</code>
      </Specimen>
      <Specimen label='font-sans · serif · mono'>
        <span className='font-sans'>Sans</span>
        <span className='font-serif'>Serif</span>
        <span className='font-mono'>Mono</span>
      </Specimen>
      <Specimen label='.eyebrow'>
        <span className='eyebrow'>Small caps</span>
      </Specimen>
    </Panel>
  );
}

export function SpaceScale() {
  return (
    <Panel className='items-end'>
      {SPACE_STEPS.map((step) => (
        <Specimen key={step} label={'spacing ' + step}>
          <span
            className='h-4 rounded-xs bg-primary'
            style={{ width: `calc(var(--spacing) * ${step})` }}
            {...tipAttrs(`p-${step}, gap-${step}, m-${step}`)}
          />
        </Specimen>
      ))}
    </Panel>
  );
}

export function RadiusScale() {
  return (
    <Panel>
      {RADII.map((step) => (
        <Specimen key={step} label={'rounded-' + step}>
          <span
            className='size-[40px] border border-input bg-popover'
            style={{ borderRadius: `var(--radius-${step})` }}
          />
        </Specimen>
      ))}
    </Panel>
  );
}

export function HeightScale() {
  return (
    <Panel className='items-end'>
      {HEIGHTS.map(([utility, size]) => (
        <Specimen key={utility} label={`${utility}: ${size}`}>
          <span className={`w-[48px] rounded-md border border-input bg-popover ${utility}`} />
        </Specimen>
      ))}
    </Panel>
  );
}

export function ColorScale() {
  return (
    <Panel className='flex-col'>
      <Specimen label='surfaces'>
        {SURFACES.map((name) => (
          <ColorChip key={name} name={name} />
        ))}
      </Specimen>
      <Specimen label='text, lines, the accent'>
        {INKS.map((name) => (
          <ColorChip key={name} name={name} />
        ))}
      </Specimen>
      <Specimen label='signals: each keeps its meaning'>
        {SIGNALS.map((name) => (
          <ColorChip key={name} name={name} />
        ))}
      </Specimen>
      <Specimen label='the diff'>
        {DIFF.map((name) => (
          <ColorChip key={name} name={name} />
        ))}
      </Specimen>
    </Panel>
  );
}

export function TintScale() {
  return (
    <Panel className='flex-col'>
      {['primary', 'add', 'destructive', 'question'].map((tone) => (
        <Specimen key={tone} label={`--tone: var(--${tone})`}>
          <span className='flex flex-wrap gap-3' style={{ '--tone': `var(--${tone})` } as CSSProperties}>
            <span className='rounded-md bg-tone-tint px-3 py-1 text-xs'>bg-tone-tint</span>
            <span className='rounded-md bg-tone-tint-strong px-3 py-1 text-xs'>bg-tone-tint-strong</span>
            <span className='rounded-md border border-tone-line px-3 py-1 text-xs'>border-tone-line</span>
            <span className='rounded-md border border-tone-line-strong px-3 py-1 text-xs'>border-tone-line-strong</span>
          </span>
        </Specimen>
      ))}
      <Specimen label='the strengths'>
        {TINTS.map((name) => (
          <Name key={name}>{'--' + name}</Name>
        ))}
      </Specimen>
    </Panel>
  );
}

export function ElevationScale() {
  return (
    <Panel className='gap-12 pb-12'>
      {[
        ['shadow-sm', 'a card, a tooltip'],
        ['shadow-md', 'a menu'],
        ['shadow-lg', 'a dialog'],
      ].map(([utility, what]) => (
        <Specimen key={utility} label={`${utility}: ${what}`}>
          <span
            className={`inline-grid h-[56px] w-[120px] place-items-center rounded-md border border-input bg-popover text-xs text-muted-foreground ${utility}`}
          >
            {utility}
          </span>
        </Specimen>
      ))}
    </Panel>
  );
}

export function LayerScale() {
  return (
    <Panel>
      <Specimen label='each layer over the one before'>
        <span className='relative block h-[120px] w-[340px]'>
          {LAYERS.map(([utility, what], index) => (
            <span
              key={utility}
              className={`absolute grid h-[48px] w-[180px] place-items-center rounded-md border border-input bg-popover font-mono text-xs text-muted-foreground shadow-sm ${utility}`}
              style={{ left: index * 80, top: index * 36 }}
              {...tipAttrs(what)}
            >
              {utility}
            </span>
          ))}
        </span>
      </Specimen>
    </Panel>
  );
}
