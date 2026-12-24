import { Fragment } from 'react';
import { Kbd as KeyCap, KbdGroup } from './shadcn/kbd.tsx';

const MODIFIERS = new Set(['⌘', '⇧', '⌥', '⌃']);

/** A shortcut's parts: "Ctrl P" → Ctrl, P; "⌘⇧P" → ⌘, ⇧, P; "⌥ click" → ⌥, then the word "click" as text. */
function parts(combo: string): { key: string; text?: boolean }[] {
  return combo.split(' ').flatMap((part): { key: string; text?: boolean }[] => {
    if (part.length > 1 && MODIFIERS.has(part[0])) return [{ key: part[0] }, ...parts(part.slice(1))];
    // a word like "click" is how to press, not a key
    return [{ key: part, text: part.length > 1 && /^[a-z]+$/.test(part) }];
  });
}

/** sm: the keys between words joined into one cap, so a small hint reads as one ("⌘F", "⌘1"). */
function joined(combo: string): { key: string; text?: boolean }[] {
  const out: { key: string; text?: boolean }[] = [];
  for (const part of parts(combo)) {
    const last = out.at(-1);
    if (part.text || !last || last.text) out.push(part);
    // multi-letter keys ("Ctrl", "Esc") keep a space between them; symbols and single letters don't
    else last.key += last.key.length > 1 && !MODIFIERS.has(last.key.at(-1)!) ? ' ' + part.key : part.key;
  }
  return out;
}

/**
 * A keyboard shortcut, on shadcn's Kbd: md beside a control, each key its own keycap; sm in a line of small text
 * (a hint), the whole combo in one cap.
 */
export function Kbd({ combo, size = 'md' }: { combo: string; size?: 'md' | 'sm' }) {
  return (
    <KbdGroup data-part='kbd-combo' data-size={size} className='align-middle whitespace-nowrap'>
      {(size === 'sm' ? joined(combo) : parts(combo)).map((part, partIndex) => (
        <Fragment key={partIndex}>
          {part.text ? (
            <span>{part.key}</span>
          ) : (
            // a lowercase letter centers on its x-height, everything else on the capitals (base.css)
            <KeyCap className={/^[a-z]$/.test(part.key) ? 'lower' : undefined}>{part.key}</KeyCap>
          )}
        </Fragment>
      ))}
    </KbdGroup>
  );
}
