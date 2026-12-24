// The sandbox's frame: a top bar (the filter, the UI size, a theme to compare with, the theme), the sections listed
// down the side, and the sections. In a compare frame (`bare`) it is the sections alone. What it changes it writes
// to the URL (url.ts) and paints on <html> as every app does (applyTheme, applyZoom).
import { useState, type UIEvent } from 'react';
import { Search } from 'lucide-react';
import { applyTheme, SUGGESTED_THEMES, themeNamed } from '@quiver/theme';
import { Brand } from '@quiver/ui/Brand.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { ListRow } from '@quiver/ui/ListRow.tsx';
import { Select } from '@quiver/ui/Select.tsx';
import { Stepper } from '@quiver/ui/Stepper.tsx';
import { ThemeMenu } from '@quiver/ui/ThemeMenu.tsx';
import { TopBar, TopBarDivider } from '@quiver/ui/TopBar.tsx';
import { applyZoom } from '@quiver/ui/zoom.ts';
import { matching, SECTIONS, type SandboxSection } from './sections/index.ts';
import { viewQuery, ZOOMS, type View } from './url.ts';

const THEMES = SUGGESTED_THEMES.map((name) => ({ name, bg: themeNamed(name).bg, accent: themeNamed(name).accent }));
const GROUPS: SandboxSection['group'][] = ['Primitives', 'Tokens'];
/** How far under the top of the scroller a section counts as the one in view, in px */
const IN_VIEW = 80;

/**
 * The scroller's ref: once the sections are drawn, the one the URL's hash names comes into view. A module function,
 * so React calls it once per scroller, not on every render.
 */
function toHash(scroller: HTMLElement | null) {
  if (scroller && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
}

/** The page in `view`, as a URL: the hash (the section) stays */
const urlOf = (view: View) => location.pathname + viewQuery(view) + location.hash;

function Sections({ sections, query }: { sections: SandboxSection[]; query: string }) {
  if (!sections.length)
    return <p className='m-0 mt-12 text-xs text-muted-foreground'>No section shows “{query.trim()}”.</p>;
  return GROUPS.map((group) => {
    const shown = sections.filter((section) => section.group === group);
    if (!shown.length) return null;
    return (
      <div key={group} data-group={group} className='pb-12'>
        <h1 className='m-0 mt-12 font-serif text-xl font-bold'>{group}</h1>
        {shown.map(({ id, title, covers, View }) => (
          <section key={id} id={id} data-section={id} className='mt-12 scroll-mt-4'>
            <header className='mb-2 flex items-baseline gap-3'>
              <h2 className='eyebrow m-0'>{title}</h2>
              <span className='font-mono text-xs text-faint'>{covers.join(' · ')}</span>
            </header>
            <View />
          </section>
        ))}
      </div>
    );
  });
}

export function Sandbox({ initial }: { initial: View }) {
  const [view, setView] = useState(initial);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(location.hash.slice(1) || SECTIONS[0]!.id);
  const shown = matching(query);

  const change = (next: View) => {
    if (next.theme !== view.theme) applyTheme(document.documentElement, themeNamed(next.theme));
    if (next.zoom !== view.zoom) applyZoom(document.documentElement, next.zoom);
    history.replaceState(null, '', urlOf(next));
    setView(next);
  };

  const jump = (id: string) => {
    setAt(id);
    history.replaceState(null, '', location.pathname + location.search + '#' + id);
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  };

  // the side list follows the section in view
  const follow = (event: UIEvent<HTMLElement>) => {
    const top = event.currentTarget.getBoundingClientRect().top + IN_VIEW;
    let current = shown[0]?.id;
    for (const section of event.currentTarget.querySelectorAll<HTMLElement>('[data-section]')) {
      if (section.getBoundingClientRect().top > top) break;
      current = section.dataset.section ?? current;
    }
    if (current && current !== at) setAt(current);
  };

  if (view.bare)
    return (
      <main ref={toHash} className='min-h-0 flex-1 overflow-y-auto px-8'>
        <Sections sections={SECTIONS} query='' />
      </main>
    );

  const step = ZOOMS.indexOf(view.zoom);
  const frame = (theme: string) => urlOf({ ...view, theme, compare: null, bare: true }).replace(location.pathname, '/');
  return (
    <>
      <TopBar>
        <Brand name='ui-sandbox' />
        <TopBarDivider />
        <span data-part='counts' className='text-xs whitespace-nowrap text-muted-foreground'>
          {SECTIONS.filter((section) => section.group === 'Primitives').length} primitives ·{' '}
          {SECTIONS.filter((section) => section.group === 'Tokens').length} scales
        </span>
        <span className='flex-1' />
        <Field
          className='w-[200px]'
          size='sm'
          icon={<Search size={13} />}
          placeholder='Filter sections'
          aria-label='Filter sections'
          wrapperId='filter'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery('')}
        />
        <Stepper
          id='zoom'
          label='UI size'
          value={view.zoom + '%'}
          lessLabel='Smaller'
          moreLabel='Larger'
          atMin={step === 0}
          atMax={step === ZOOMS.length - 1}
          onStep={(delta) => change({ ...view, zoom: ZOOMS[step + delta]! })}
        />
        <Select
          id='compare'
          label='Compare with'
          size='sm'
          value={view.compare ?? ''}
          options={[
            { value: '', label: 'One theme' },
            ...THEMES.filter((theme) => theme.name !== view.theme).map(({ name }) => ({
              value: name,
              label: 'Beside ' + name,
            })),
          ]}
          onChange={(compare) => change({ ...view, compare: compare || null })}
        />
        <ThemeMenu
          theme={view.theme}
          themes={THEMES}
          onPick={(theme) => change({ ...view, theme, compare: view.compare === theme ? null : view.compare })}
        />
      </TopBar>
      <div className='flex min-h-0 flex-1'>
        <nav data-part='section-list' className='w-[200px] flex-none overflow-y-auto border-r border-border p-2'>
          {GROUPS.map((group) => {
            const listed = shown.filter((section) => section.group === group);
            if (!listed.length) return null;
            return (
              <div key={group} className='mb-3 grid gap-1'>
                <span className='eyebrow px-2 py-1'>{group}</span>
                {listed.map(({ id, title }) => (
                  <ListRow
                    key={id}
                    data-target={id}
                    selected={at === id}
                    className='px-2 py-1 text-xs'
                    onClick={() => jump(id)}
                  >
                    {title}
                  </ListRow>
                ))}
              </div>
            );
          })}
        </nav>
        {view.compare ? (
          <div data-part='compare' className='flex min-w-0 flex-1'>
            {[view.theme, view.compare].map((theme) => (
              <iframe
                key={theme}
                data-theme={theme}
                title={'The sandbox in ' + theme}
                src={frame(theme)}
                className='min-w-0 flex-1 border-0 border-r border-border last:border-r-0'
              />
            ))}
          </div>
        ) : (
          <main
            ref={toHash}
            data-part='sections'
            className='min-h-0 min-w-0 flex-1 overflow-y-auto px-8'
            onScroll={follow}
          >
            <Sections sections={shown} query={query} />
          </main>
        )}
      </div>
    </>
  );
}
