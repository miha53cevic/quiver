import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';
import { cn } from './cn.ts';
import {
  Card as CardBox,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader as Head,
  CardTitle,
} from './shadcn/card.tsx';

/** A Card's look (shadcn's card: its corners, surface and ring) as classes, for markup built as text (an Ask answer) */
export const CARD = 'rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10';

interface CardProps {
  children: ReactNode;
  /** sm: a card among others in a pane or a dialog (12px in) · md: shadcn's default (16px in) */
  size?: 'sm' | 'md';
  /**
   * No padding or gap of its own: what's inside draws its own (a strip over code, a list of rows, a diagram).
   * The ring and the rounded corners stay.
   */
  flush?: boolean;
  className?: string;
  style?: CSSProperties;
  id?: string;
  role?: string;
  'aria-label'?: string;
  ref?: Ref<HTMLDivElement>;
  /** A card that opens what it holds as a whole (lens's inbox cards, `role='button'`) */
  onClick?: (event: MouseEvent<HTMLDivElement>) => void;
  /** Data attributes, for the page's own use (`data-part`, which replaces the card's own) */
  [data: `data-${string}`]: string | undefined;
}

/**
 * A surface that holds one thing (an algorithm, a drawing, a setup step): shadcn's Card, set off by its ring
 * (`ring-foreground/10`), never a border or a shadow of its own. What floats over the page isn't a card: that is
 * the popover look, from the component that draws it.
 */
export function Card({ children, size = 'md', flush = false, className, ...rest }: CardProps) {
  return (
    <CardBox
      data-part='card'
      {...rest}
      size={size === 'sm' ? 'sm' : 'default'}
      className={cn(flush && 'gap-0 py-0', className)}
    >
      {children}
    </CardBox>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  /** Under the title, muted */
  description?: ReactNode;
  /** At its end, beside the title and the description: a button, an icon */
  action?: ReactNode;
  className?: string;
}

/** A card's title row, as shadcn lays it out. */
export function CardHeader({ title, description, action, className }: CardHeaderProps) {
  return (
    <Head data-part='card-header' className={className}>
      <CardTitle className='font-medium'>{title}</CardTitle>
      {description && <CardDescription>{description}</CardDescription>}
      {action && <CardAction>{action}</CardAction>}
    </Head>
  );
}

/** What a card holds, at the card's padding. */
export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <CardContent data-part='card-body' className={className}>
      {children}
    </CardContent>
  );
}
