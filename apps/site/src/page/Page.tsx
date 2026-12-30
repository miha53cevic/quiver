import type { AnchorHTMLAttributes } from 'react';
import { Brand } from '@quiver/ui/Brand.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { installCommand, sourceUrl } from '@quiver/update';
import { APPS, DESCRIPTION, NEEDS, REPO_URL, type AppInfo } from './content.ts';
import { Tour } from './Tour.tsx';

const COLUMN = 'mx-auto w-full max-w-7xl px-6';
const HEADING = 'font-serif font-semibold tracking-tight text-balance';

/** A link to another page. @quiver/ui's TextLink is a button. */
const Link = ({ className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...props}
    className={cn(
      'rounded-sm underline decoration-input underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring',
      className,
    )}
  />
);

/** quiver's mark (.github/assets/logo.svg), bare, in the page's colors */
const Mark = () => (
  <svg
    width={28}
    height={28}
    viewBox='6 0 52 64'
    fill='none'
    strokeWidth='6'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden
  >
    <path
      d='M20 28V50a8 8 0 0 0 8 8H36a8 8 0 0 0 8-8V28M16 28H48M24 28L14 10M40 28L50 10'
      className='stroke-foreground'
    />
    <path d='M32 28V6M26 12L32 6L38 12' className='stroke-primary' />
  </svg>
);

const Top = () => (
  <header className={cn(COLUMN, 'flex items-center justify-between py-6')}>
    <span className='flex items-center gap-3'>
      <Mark />
      <Brand name='quiver' className='text-2xl' />
    </span>
    <Link href={REPO_URL} className='text-sm'>
      Source on GitHub
    </Link>
  </header>
);

const Intro = () => (
  <div className={cn(COLUMN, 'grid gap-12 pt-16 pb-20 md:grid-cols-[3fr_2fr] md:items-end')}>
    <div>
      {/* a line breaks between the three, never inside one */}
      <h1 className={cn(HEADING, 'text-5xl md:text-6xl')}>
        Plan it, <span className='whitespace-nowrap'>review it,</span>{' '}
        <span className='whitespace-nowrap'>tidy up after it</span>
      </h1>
      <p className='mt-6 max-w-xl text-lg/relaxed text-muted-foreground'>{DESCRIPTION}</p>
    </div>
    <nav aria-label='The three tools' className='divide-y border-y'>
      {APPS.map((app) => (
        <a
          key={app.name}
          href={`#${app.name}`}
          className='motion-bg flex items-baseline justify-between px-2 py-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring'
        >
          <Brand name={app.name} className='text-2xl' />
          <span className='text-sm text-muted-foreground'>{app.verb}</span>
        </a>
      ))}
    </nav>
  </div>
);

const Section = ({ app, first }: { app: AppInfo; first: boolean }) => (
  <section id={app.name} data-part='app' className='border-t'>
    <div className={cn(COLUMN, 'grid grid-cols-[minmax(0,1fr)] gap-8 py-20')}>
      <div className='grid items-end gap-x-12 gap-y-4 md:grid-cols-2'>
        <div>
          <Brand name={app.name} className='text-xl text-muted-foreground' />
          <h2 className={cn(HEADING, 'mt-2 text-4xl')}>{app.title}</h2>
        </div>
        <p className='text-base/relaxed text-muted-foreground'>{app.text}</p>
      </div>
      <Tour shots={app.shots} eager={first} />
      <div className='min-w-0'>
        <CopyCommand block command={installCommand(app.name)} className='my-0 rounded-lg py-3' />
        <p className='mt-3 text-sm text-muted-foreground'>
          {app.note} <Link href={sourceUrl(app.name)}>More about {app.name}</Link>
        </p>
      </div>
    </div>
  </section>
);

const Needs = () => (
  <section className='border-t'>
    <div className={cn(COLUMN, 'grid gap-8 py-16 md:grid-cols-[1fr_2fr]')}>
      <h2 className={cn(HEADING, 'text-2xl')}>Before you install</h2>
      <dl className='grid gap-x-8 gap-y-6 text-sm/relaxed sm:grid-cols-2'>
        {NEEDS.map(([term, text]) => (
          <div key={term}>
            <dt className='font-medium'>{term}</dt>
            <dd className='mt-1 text-muted-foreground'>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

const Bottom = () => (
  <footer className='border-t'>
    <div className={cn(COLUMN, 'flex flex-wrap justify-between gap-4 py-8 text-sm text-muted-foreground')}>
      <span>The pictures are the real apps, open on a small made-up project.</span>
      <Link href={REPO_URL}>{REPO_URL.replace('https://', '')}</Link>
    </div>
  </footer>
);

export const Page = () => (
  <>
    <Top />
    <main>
      <Intro />
      {APPS.map((app, index) => (
        <Section key={app.name} app={app} first={index === 0} />
      ))}
      <Needs />
    </main>
    <Bottom />
  </>
);
