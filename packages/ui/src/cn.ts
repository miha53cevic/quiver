import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Tailwind's merge, told about the utilities quiver adds to Tailwind's scales: by default it reads `text-code` as
 * a color, and `text-code text-primary` would lose the size.
 */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['code'],
      spacing: ['screen-w', 'screen-h'],
    },
    classGroups: {
      transition: [{ motion: ['bg', 'colors'] }],
    },
  },
});

/**
 * Classes for a component that takes a `className`, as shadcn's `cn` (its sources import this one): conditions as
 * clsx reads them, then a later class beats the earlier one it conflicts with, so a page overrides a primitive by
 * naming what differs. Not for code rows, which are the hot path: those classes are constants.
 */
export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
