import { cn } from './cn.ts';

interface BrandProps {
  /** The app's name, lowercase as it's written: lens, floorplan, sprig */
  name: string;
  /** A heading where the name is the screen's title (Start), a span in a bar */
  as?: 'span' | 'h1';
  className?: string;
}

/** The app's name, as every quiver page writes it: the name, then the accent's dot. */
export function Brand({ name, as: Tag = 'span', className }: BrandProps) {
  return (
    <Tag
      data-part='brand'
      className={cn('m-0 mr-1 flex-none font-serif text-xl leading-none font-bold tracking-[-0.01em]', className)}
    >
      {name}
      <em className='text-primary not-italic'>.</em>
    </Tag>
  );
}
