// The design tokens (tokens.css), drawn: each scale's every step by its token's name. A scale is closed, so what is
// here is all there is: a size between two steps is a new token, not a number in a class.
import type { CSSProperties } from 'react';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { Panel, Specimen } from '../../Specimen.tsx';

const TEXT_STEPS = ['2xs', 'xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl'];
const SPACE_STEPS = [1, 2, 3, 4, 5, 6, 7, 8];
const RADII = ['xs', 'sm', 'md', 'lg', 'full'];
const HEIGHTS = [
  ['h-control-xs', '--control-h-xs'],
  ['h-control-sm', '--control-h-sm'],
  ['h-control', '--control-h'],
  ['h-control-lg', '--control-h-lg'],
];
const SURFACES = ['bg', 'surface', 'surface-2', 'raised', 'hover-bg', 'selected-bg', 'scrim', 'skeleton'];
const INKS = ['text', 'muted', 'faint', 'line', 'line-strong', 'accent', 'accent-fg', 'focus'];
const SIGNALS = ['add', 'mod', 'del', 'ren', 'danger', 'risk', 'bug', 'question', 'breaks'];
const DIFF = ['add-bg', 'del-bg', 'diff-add-line', 'diff-del-line', 'diff-add-text', 'diff-del-text'];
const TINTS = ['tint', 'tint-strong', 'tint-line', 'tint-line-strong'];
const LAYERS = ['sticky', 'float', 'tip'];

/** A token's name, as the code writes it */
const Name = ({ children }: { children: string }) => <span className='font-mono text-2xs text-faint'>{children}</span>;

function ColorChip({ name }: { name: string }) {
  return (
    <span data-part='color-chip' className='inline-flex w-[132px] items-center gap-2'>
      <i className='size-6 flex-none rounded-sm border border-line-strong' style={{ background: `var(--${name})` }} />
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
        <Specimen key={step} label={'--space-' + step}>
          <span
            className='h-4 rounded-xs bg-accent'
            style={{ width: `var(--space-${step})` }}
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
            className='size-[40px] border border-line-strong bg-raised'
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
      {HEIGHTS.map(([utility, token]) => (
        <Specimen key={utility} label={utility}>
          <span
            className='w-[48px] rounded-md border border-line-strong bg-raised'
            style={{ height: `var(${token})` }}
            {...tipAttrs(token)}
          />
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
      {['accent', 'add', 'danger', 'question'].map((tone) => (
        <Specimen key={tone} label={`--tone: var(--${tone})`}>
          <span className='flex flex-wrap gap-3' style={{ '--tone': `var(--${tone})` } as CSSProperties}>
            <span className='rounded-md bg-tone-tint px-3 py-1 text-sm'>bg-tone-tint</span>
            <span className='rounded-md bg-tone-tint-strong px-3 py-1 text-sm'>bg-tone-tint-strong</span>
            <span className='rounded-md border border-tone-line px-3 py-1 text-sm'>border-tone-line</span>
            <span className='rounded-md border border-tone-line-strong px-3 py-1 text-sm'>border-tone-line-strong</span>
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
    <Panel className='gap-8 pb-8'>
      {[
        ['shadow-1', 'a card, a tooltip'],
        ['shadow-2', 'a menu'],
        ['shadow-3', 'a dialog'],
      ].map(([utility, what]) => (
        <Specimen key={utility} label={`${utility}: ${what}`}>
          <span
            className='inline-grid h-[56px] w-[120px] place-items-center rounded-md border border-line-strong bg-raised text-xs text-muted'
            style={{ boxShadow: `var(--elev-${utility.slice(-1)})` }}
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
          {LAYERS.map((layer, index) => (
            <span
              key={layer}
              className='absolute grid h-[48px] w-[180px] place-items-center rounded-md border border-line-strong bg-raised font-mono text-2xs text-muted shadow-1'
              style={{ zIndex: `var(--z-${layer})`, left: index * 80, top: index * 36 }}
            >
              {'z-(--z-' + layer + ')'}
            </span>
          ))}
        </span>
      </Specimen>
    </Panel>
  );
}
