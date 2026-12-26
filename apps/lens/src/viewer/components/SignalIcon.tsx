import { ArrowUpRight, CircleAlert, CircleHelp, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import type { SignalId } from '../store.ts';

const ICONS: Record<SignalId | 'dismissed', LucideIcon> = {
  bug: TriangleAlert,
  risk: CircleAlert,
  question: CircleHelp,
  breaks: ArrowUpRight,
  dismissed: X,
};

interface SignalIconProps {
  signal: keyof typeof ICONS;
  size?: number;
}

/** A signal's icon: ⚠ bug, ! risk, ? question, ↗ breaks callers, ✕ dismissed. */
export function SignalIcon({ signal, size = 12 }: SignalIconProps) {
  const Icon = ICONS[signal];
  return <Icon size={size} strokeWidth={2.4} aria-hidden />;
}
