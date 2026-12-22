// Clear saved data: what an app keeps that the reader can clear, one kind per entry of the app's own list
// (lens's and floorplan's CLEAR_KINDS). The app's command and its page's dialog (ClearData.tsx) both list the
// kinds, so a new kind is one more entry there. Settings aren't data: no kind touches them. No Node here: the
// kinds themselves, which read and remove files, are the app's.

/** The open thing's data (this review, this plan), or all of it */
export type ClearScope = 'this' | 'all';

/** What a clear would remove, or did */
export interface ClearPlan {
  /** In the kind's own unit (a summary is one review) */
  count: number;
  /** Repo-relative and `/`-separated, or `~/…` for what's in the app's home */
  paths: string[];
}

/** One kind, with what each scope it offers would remove: what the page's dialog gets */
export interface ClearKindInfo {
  id: string;
  label: string;
  /** What one of `count` is, singular and plural */
  unit: [string, string];
  plans: Partial<Record<ClearScope, ClearPlan>>;
  /** What clearing it would interrupt now, said beside it */
  warning: string | null;
}

/** One kind of saved data, at `Where` (the app's: its repository, the open review or plan) */
export interface ClearKind<Where> {
  id: string;
  label: string;
  unit: [string, string];
  /** The scopes it offers here: "this" only when there is something open to name */
  scopes(at: Where): ClearScope[];
  describe(at: Where, scope: ClearScope): ClearPlan;
  clear(at: Where, scope: ClearScope): ClearPlan;
  warning?(at: Where): string | null;
}

export function describeKinds<Where>(kinds: ClearKind<Where>[], at: Where): ClearKindInfo[] {
  return kinds.map((kind) => ({
    id: kind.id,
    label: kind.label,
    unit: kind.unit,
    plans: Object.fromEntries(kind.scopes(at).map((scope) => [scope, kind.describe(at, scope)])),
    warning: kind.warning?.(at) ?? null,
  }));
}

interface ClearOptions<Where> {
  /** The error to throw (the app's own, which its command prints as a message) */
  fail?: (message: string) => Error;
  /** Why `kind` can't be cleared for `scope` here, when the app can say more than "can't" */
  refused?: (kind: ClearKind<Where>, scope: string, at: Where) => string | null;
}

/**
 * Clears the picked kinds, each in its scope. A kind or a scope it doesn't offer is an error before anything
 * is removed. `picks` comes from a request: its scopes are checked, not trusted.
 */
export function clearKinds<Where>(
  kinds: ClearKind<Where>[],
  at: Where,
  picks: Record<string, unknown>,
  { fail = (message) => new Error(message), refused }: ClearOptions<Where> = {},
): Record<string, ClearPlan> {
  const chosen = Object.entries(picks).map(([id, scope]) => {
    const kind = kinds.find((known) => known.id === id);
    if (!kind) throw fail(`nothing called "${id}" to clear`);
    if (!kind.scopes(at).includes(scope as ClearScope)) {
      throw fail(
        refused?.(kind, String(scope), at) ??
          `${kind.label.toLowerCase()} can't be cleared for "${String(scope)}" here`,
      );
    }
    return { kind, scope: scope as ClearScope };
  });
  return Object.fromEntries(chosen.map(({ kind, scope }) => [kind.id, kind.clear(at, scope)]));
}

/** "1 review", "3 marks" */
export const countText = (unit: readonly [string, string], count: number): string =>
  `${count} ${unit[count === 1 ? 0 : 1]}`;
