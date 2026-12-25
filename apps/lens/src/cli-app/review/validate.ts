import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import { LIMITS } from './bundle.ts';
import { opensBlock, PSEUDO_BLOCKS } from './pseudocode.ts';
import { checkCaller, isShownLine } from './fit.ts';
import { placedHash } from './units.ts';
import { assetName, CHANGE_MARKS, PREVIEW_MAX_BYTES, previewProblems } from './previews.ts';
import {
  PREVIEWS_DIR,
  unitSetHash,
  type Break,
  type Bundle,
  type BundleUnit,
  type Concern,
  type ConcernKind,
  type PseudocodeRow,
  type SequenceStep,
  type StepChange,
  type StoredPreview,
  type StoredPseudocode,
  type StoredSequence,
  type StoredReview,
  type UnitReview,
} from './store.ts';

// `lens review submit`: every claim in the agent's result must point at real
// code — a changed/removed line of the unit, or a caller line that exists and
// mentions the unit. What doesn't is dropped with a reason the agent can act on.

export interface SubmitOutcome {
  stored: StoredReview;
  accepted: string[];
  acceptedOverview: boolean;
  acceptedPreviews: number;
  acceptedSequences: number;
  acceptedPseudocode: number;
  /** How the accepted pseudocode reads wrong, as advice the agent can act on (never enforced) */
  pseudocodeAdvice: string[];
  /** The accepted previews' files, by the asset name the stored previews give them: for writeAssets */
  assets: Map<string, string>;
  dropped: string[];
}

const CONCERN_KINDS: ConcernKind[] = ['bug', 'risk', 'question'];

/** A preview file the result names: in the bundle's previews/ folder */
const PREVIEW_FILE = new RegExp(`^${PREVIEWS_DIR}/[\\w.-]+\\.html$`);

/** The one shape check every submit needs: an object with a "units" object. */
export function hasUnits(result: unknown): result is {
  units: Record<string, unknown>;
  overview?: unknown;
  previews?: unknown;
  sequences?: unknown;
  pseudocode?: unknown;
} {
  if (typeof result !== 'object' || result === null) return false;
  const units = (result as { units?: unknown }).units;
  return typeof units === 'object' && units !== null && !Array.isArray(units);
}

export function validateResult(
  bundle: Bundle,
  result: unknown,
  root: string,
  previous: StoredReview | null,
): SubmitOutcome {
  const dropped: string[] = [];
  const accepted: string[] = [];
  const stored: StoredReview = previous
    ? { ...previous, units: { ...previous.units } }
    : { version: 2, updatedAt: '', units: {} };
  const byId = new Map(bundle.units.map((u) => [u.id, u]));
  const fileCache = new Map<string, string[] | null>();

  if (!hasUnits(result)) {
    return {
      stored,
      accepted,
      acceptedOverview: false,
      acceptedPreviews: 0,
      acceptedSequences: 0,
      acceptedPseudocode: 0,
      pseudocodeAdvice: [],
      assets: new Map(),
      dropped: ['result must be an object with a "units" object'],
    };
  }
  const raw = result;

  for (const [id, entry] of Object.entries(raw.units)) {
    const unit = byId.get(id);
    if (!unit) {
      dropped.push(`${id}: unknown unit id (copy ids from the tasks file)`);
      continue;
    }
    const review = checkUnit(id, unit, entry, byId, root, fileCache, dropped);
    if (!review) continue;
    stored.units[id] = { ...review, hash: unit.hash, anchor: unit.anchor };
    accepted.push(id);
  }

  let acceptedOverview = false;
  if (raw.overview !== undefined) {
    const entry = (raw.overview ?? {}) as { what?: unknown; title?: unknown };
    const what = paragraphs(entry.what, LIMITS.overview);
    if (!what) dropped.push(`overview: what ${describe(entry.what, LIMITS.overview)}`);
    else {
      const title = text(entry.title, LIMITS.overviewTitle);
      if (!title && entry.title !== undefined && entry.title !== null) {
        dropped.push(`overview: title ${describe(entry.title, LIMITS.overviewTitle)} — left out`);
      }
      stored.overview = { what, hash: unitSetHash(bundle.units), ...(title ? { title } : {}) };
      acceptedOverview = true;
    }
  }
  // previews, sequences and algorithms: a whole-diff pass's first valid ones replace the stored ones,
  // and later submits replace by title
  const assets = new Map<string, string>();
  const dir = join(root, '.lens', 'review', bundle.key);
  const previews = listOf(raw.previews, 'previews', dropped)
    .map((p, i) => checkPreview(p, i, byId, dir, assets, dropped))
    .filter((p): p is StoredPreview => p !== null);
  const sequences = listOf(raw.sequences, 'sequences', dropped)
    .map((q, i) => checkSequence(q, i, byId, dropped))
    .filter((q): q is StoredSequence => q !== null);
  if (bundle.wholeDiff && stored.drawingsPass !== bundle.createdAt && previews.length + sequences.length > 0) {
    stored.previews = [];
    stored.sequences = [];
    stored.drawingsPass = bundle.createdAt;
  }
  if (previews.length > 0) stored.previews = byTitle(stored.previews ?? [], previews);
  // a pass that asked for drawings, answered: none is an answer too, so the final pass isn't asked again
  if (bundle.wholeDiff && bundle.drawings) stored.drawn = unitSetHash(bundle.units);
  if (sequences.length > 0) stored.sequences = byTitle(stored.sequences ?? [], sequences);
  const pseudocodeAdvice: string[] = [];
  const acceptedPseudocode = keepPseudocode(
    listOf(raw.pseudocode, 'pseudocode', dropped),
    bundle,
    stored,
    byId,
    dropped,
    pseudocodeAdvice,
  );
  // asked and answered: none (nothing a reviewer must follow) is an answer too
  if (bundle.wholeDiff && bundle.pseudocode) stored.pseudocoded = unitSetHash(bundle.units);
  stored.updatedAt = new Date().toISOString();
  return {
    stored,
    accepted,
    acceptedOverview,
    acceptedPreviews: new Set(previews.map((p) => p.title)).size,
    acceptedSequences: new Set(sequences.map((q) => q.title)).size,
    acceptedPseudocode,
    pseudocodeAdvice,
    assets,
    dropped,
  };
}

/**
 * The algorithms of this submit: as drawings are, a whole-diff pass's first valid ones replace the
 * stored ones, later ones replace by title. A bad row drops its whole algorithm: rows only make sense
 * in sequence. Returns how many were kept; how one reads wrong goes to `advice`.
 */
function keepPseudocode(
  raw: unknown[],
  bundle: Bundle,
  stored: StoredReview,
  byId: Map<string, BundleUnit>,
  dropped: string[],
  advice: string[],
): number {
  const kept = new Map<string, StoredPseudocode>();
  raw.forEach((entry, i) => {
    const algorithm = (entry ?? {}) as Record<string, unknown>;
    const title = text(algorithm.title, LIMITS.pseudoTitle);
    const where = `pseudocode[${i}]${title ? ` "${title}"` : ''}`;
    if (!title) return void dropped.push(`${where}: title ${describe(algorithm.title, LIMITS.pseudoTitle)}`);
    if (kept.has(title)) return void dropped.push(`${where}: "${title}" is there already: one algorithm per title`);
    const rawRows = Array.isArray(algorithm.rows) ? algorithm.rows : [];
    if (rawRows.length === 0 || rawRows.length > LIMITS.pseudoRows)
      return void dropped.push(`${where}: rows must hold 1–${LIMITS.pseudoRows} rows`);
    const rows: PseudocodeRow[] = [];
    const units: Record<string, string> = {};
    for (const [rowIndex, rawRow] of rawRows.entries()) {
      const at = `${where} rows[${rowIndex}]`;
      const problem = checkPseudocodeRow(rawRow, rows[rowIndex - 1] ?? null, byId);
      if (typeof problem === 'string') return void dropped.push(`${at}: ${problem} — algorithm dropped`);
      rows.push(problem);
      units[problem.unit] = placedHash(byId.get(problem.unit)!);
    }
    kept.set(title, { title, rows, units });
    rows.forEach((row, rowIndex) => {
      const above = rows[rowIndex - 1];
      if (above && row.depth > above.depth && ![above.before, above.now].some((step) => step && opensBlock(step)))
        advice.push(
          `"${title}" rows[${rowIndex}] is indented under a step that opens no block: indent only under ${PSEUDO_BLOCKS.join(' / ')}`,
        );
      const next = rows[rowIndex + 1];
      if (row.now === null && next && next.before === null && next.depth === row.depth)
        advice.push(
          `"${title}" rows[${rowIndex}] and [${rowIndex + 1}] read as one step changed: write it as one row with before and now`,
        );
    });
  });
  if (kept.size === 0) return 0;
  if (bundle.wholeDiff && stored.pseudocodePass !== bundle.createdAt) {
    stored.pseudocode = [];
    stored.pseudocodePass = bundle.createdAt;
  }
  stored.pseudocode = byTitle(stored.pseudocode ?? [], [...kept.values()]);
  return kept.size;
}

/** A row as stored, or why it can't be. `above` is the row before it (null for the first). */
function checkPseudocodeRow(
  raw: unknown,
  above: PseudocodeRow | null,
  byId: Map<string, BundleUnit>,
): PseudocodeRow | string {
  const row = (raw ?? {}) as Record<string, unknown>;
  const depth = row.depth;
  const deepest = above ? Math.min(above.depth + 1, LIMITS.pseudoDepth) : 0;
  if (typeof depth !== 'number' || !Number.isInteger(depth) || depth < 0 || depth > deepest)
    return above
      ? `depth must be a whole number from 0 to ${deepest} (one more than the row above at most)`
      : 'depth must be 0 for the first row';
  // null is no step on that side; anything else must be a step's text
  const side = (value: unknown): string | null | undefined =>
    value === null ? null : (text(value, LIMITS.pseudoLine) ?? undefined);
  const before = side(row.before);
  const now = side(row.now);
  if (before === undefined) return `before ${describe(row.before, LIMITS.pseudoLine)} (or null for a new step)`;
  if (now === undefined) return `now ${describe(row.now, LIMITS.pseudoLine)} (or null for a removed step)`;
  if (before === null && now === null) return 'before and now are both null: a row is a step on at least one side';
  const unit = typeof row.unit === 'string' ? byId.get(row.unit) : undefined;
  if (!unit) return `unknown unit ${JSON.stringify(row.unit)} (copy ids from the tasks file)`;
  const line = typeof row.line === 'string' ? row.line.trim().toUpperCase() : '';
  if (!line.startsWith(now === null ? 'O' : 'N'))
    return now === null
      ? 'a removed step cites a removed line (O…)'
      : 'a step with now cites a line of the new code (N…)';
  if (!isShownLine(unit, line)) return `line "${row.line}" is not a line of ${unit.id}`;
  return { depth, before, now, unit: unit.id, line };
}

/** The stored entries with these in their place: one of the same title is replaced, a title twice is the last one. */
function byTitle<T extends { title: string }>(stored: T[], added: T[]): T[] {
  const titles = new Set(added.map((entry) => entry.title));
  return [
    ...stored.filter((entry) => !titles.has(entry.title)),
    ...new Map(added.map((entry) => [entry.title, entry])).values(),
  ];
}

/** An optional list field of the result: absent is none, anything but an array is reported. */
function listOf(value: unknown, field: string, dropped: string[]): unknown[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value;
  dropped.push(`${field}: must be an array`);
  return [];
}

/** unit ids → their placed hashes when this was drawn (a moved unit's lines are elsewhere); null (reported) when one isn't a unit of the diff */
function hashesOf(
  ids: unknown,
  byId: Map<string, BundleUnit>,
  where: string,
  dropped: string[],
): Record<string, string> | null {
  if (!Array.isArray(ids) || ids.length === 0) {
    dropped.push(`${where}: units must list the unit ids it shows`);
    return null;
  }
  const out: Record<string, string> = {};
  for (const id of ids) {
    const unit = typeof id === 'string' ? byId.get(id) : undefined;
    if (!unit) {
      dropped.push(`${where}: unknown unit ${JSON.stringify(id)} (copy ids from the tasks file)`);
      return null;
    }
    out[unit.id] = placedHash(unit);
  }
  return out;
}

function checkPreview(
  p: unknown,
  i: number,
  byId: Map<string, BundleUnit>,
  dir: string,
  assets: Map<string, string>,
  dropped: string[],
): StoredPreview | null {
  const r = (p ?? {}) as Record<string, unknown>;
  const title = text(r.title, LIMITS.previewTitle);
  const where = `previews[${i}]${title ? ` "${title}"` : ''}`;
  if (!title) {
    dropped.push(`${where}: title ${describe(r.title, LIMITS.previewTitle)}`);
    return null;
  }
  const units = hashesOf(r.units, byId, where, dropped);
  if (!units) return null;
  const file = (field: 'now' | 'before'): string | null | undefined => {
    const value = r[field];
    if (field === 'before' && (value === undefined || value === null)) return undefined;
    if (typeof value !== 'string' || !PREVIEW_FILE.test(value)) {
      dropped.push(
        `${where}: ${field} must be a file in the bundle's ${PREVIEWS_DIR}/ folder, like "${PREVIEWS_DIR}/checkout.html"`,
      );
      return null;
    }
    const path = join(dir, value);
    if (!existsSync(path) || !statSync(path).isFile()) {
      dropped.push(`${where}: ${field} "${value}" not found`);
      return null;
    }
    if (statSync(path).size > PREVIEW_MAX_BYTES) {
      dropped.push(`${where}: ${field} "${value}" is over ${PREVIEW_MAX_BYTES / 1000} KB — keep only the CSS it uses`);
      return null;
    }
    const html = readFileSync(path, 'utf8');
    const problems = previewProblems(html, new Set(Object.keys(units)));
    if (problems.length > 0) {
      dropped.push(`${where}: ${field} "${value}" ${problems.join('; ')}`);
      return null;
    }
    const name = assetName(html);
    assets.set(name, html);
    return name;
  };
  const now = file('now');
  const before = file('before');
  if (!now || before === null) return null;
  return { title, units, now, ...(before ? { before } : {}) };
}

function checkSequence(q: unknown, i: number, byId: Map<string, BundleUnit>, dropped: string[]): StoredSequence | null {
  const r = (q ?? {}) as Record<string, unknown>;
  const title = text(r.title, LIMITS.previewTitle);
  const where = `sequences[${i}]${title ? ` "${title}"` : ''}`;
  if (!title) {
    dropped.push(`${where}: title ${describe(r.title, LIMITS.previewTitle)}`);
    return null;
  }
  const lanes = Array.isArray(r.lanes) ? r.lanes.map((lane) => text(lane, LIMITS.lane)) : [];
  if (
    lanes.length < 2 ||
    lanes.length > LIMITS.lanes ||
    lanes.some((lane) => lane === null) ||
    new Set(lanes).size !== lanes.length
  ) {
    dropped.push(`${where}: lanes must be 2–${LIMITS.lanes} different names of ≤${LIMITS.lane} chars`);
    return null;
  }
  const laneSet = new Set(lanes as string[]);
  const rawSteps = Array.isArray(r.steps) ? r.steps : [];
  if (rawSteps.length === 0 || rawSteps.length > LIMITS.steps) {
    dropped.push(`${where}: steps must hold 1–${LIMITS.steps} steps`);
    return null;
  }
  const steps: SequenceStep[] = [];
  const units: Record<string, string> = {};
  for (const [stepIndex, rawStep] of rawSteps.entries()) {
    const at = `${where} steps[${stepIndex}]`;
    const s = (rawStep ?? {}) as Record<string, unknown>;
    const from = typeof s.from === 'string' ? s.from.trim() : '';
    const to = typeof s.to === 'string' ? s.to.trim() : '';
    if (!laneSet.has(from) || !laneSet.has(to)) {
      dropped.push(`${at}: from and to must be lanes of the sequence — diagram dropped`);
      return null;
    }
    const label = text(s.label, LIMITS.stepLabel);
    if (!label) {
      dropped.push(`${at}: label ${describe(s.label, LIMITS.stepLabel)} — diagram dropped`);
      return null;
    }
    const step: SequenceStep = { from, to, label };
    if (s.change !== undefined && s.change !== null) {
      if (!(CHANGE_MARKS as readonly unknown[]).includes(s.change)) {
        dropped.push(`${at}: change must be one of ${CHANGE_MARKS.join(', ')} — diagram dropped`);
        return null;
      }
      step.change = s.change as StepChange;
    }
    if (s.was !== undefined && s.was !== null) {
      const was = text(s.was, LIMITS.stepLabel);
      if (step.change !== 'changed' || !was) {
        dropped.push(`${at}: was is what a changed step said before (≤${LIMITS.stepLabel}) — diagram dropped`);
        return null;
      }
      step.was = was;
    }
    if (s.unit !== undefined && s.unit !== null) {
      const unit = typeof s.unit === 'string' ? byId.get(s.unit) : undefined;
      if (!unit) {
        dropped.push(`${at}: unknown unit ${JSON.stringify(s.unit)} — diagram dropped`);
        return null;
      }
      const line = typeof s.line === 'string' ? s.line.trim().toUpperCase() : '';
      if (!isShownLine(unit, line)) {
        dropped.push(
          `${at}: line "${s.line}" is not a line of ${unit.id} (N… for a shown line, O… for a removed one) — diagram dropped`,
        );
        return null;
      }
      step.unit = unit.id;
      step.line = line;
      units[unit.id] = placedHash(unit);
    } else if (step.change) {
      dropped.push(`${at}: a ${step.change} step needs the unit and line that make it — diagram dropped`);
      return null;
    }
    steps.push(step);
  }
  if (!steps.some((step) => step.change)) {
    dropped.push(`${where}: no step is added, changed or removed — a sequence shows what the diff changes`);
    return null;
  }
  return { title, lanes: lanes as string[], steps, units };
}

/** Like text(), but keeps blank-line paragraph breaks. */
function paragraphs(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const t = value
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
  return t.length > 0 && t.length <= max ? t : null;
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const t = value.replace(/\s+/g, ' ').trim();
  return t.length > 0 && t.length <= max ? t : null;
}

function describe(value: unknown, max: number): string {
  if (typeof value !== 'string' || value.trim() === '') return 'missing';
  return `${value.trim().length} chars, max ${max}`;
}

function checkUnit(
  id: string,
  unit: BundleUnit,
  entry: unknown,
  byId: Map<string, BundleUnit>,
  root: string,
  fileCache: Map<string, string[] | null>,
  dropped: string[],
): UnitReview | null {
  if (typeof entry !== 'object' || entry === null) {
    dropped.push(`${id}: entry must be an object`);
    return null;
  }
  const e = entry as Record<string, unknown>;

  /** A list field: absent is empty; anything but an array is reported, not silently emptied. */
  const list = (field: 'breaks' | 'concerns'): unknown[] => {
    const v = e[field];
    if (v === undefined || v === null) return [];
    if (Array.isArray(v)) return v;
    dropped.push(`${id}: ${field} must be an array — none kept`);
    return [];
  };

  const breaks: Break[] = [];
  list('breaks').forEach((b: unknown, i: number) => {
    const where = `${id} breaks[${i}]`;
    const br = (b ?? {}) as Record<string, unknown>;
    const said = text(br.text, LIMITS.breakText);
    if (!said) {
      dropped.push(`${where}: text ${describe(br.text, LIMITS.breakText)}`);
      return;
    }
    const callers: string[] = [];
    for (const c of Array.isArray(br.callers) ? br.callers : []) {
      const problem = checkCaller(c, unit, root, fileCache);
      if (problem) dropped.push(`${where}: caller ${JSON.stringify(c)} ${problem}`);
      else callers.push(normalizeCaller(c as string));
    }
    if (callers.length === 0) {
      dropped.push(`${where}: no valid callers left — break dropped`);
      return;
    }
    breaks.push({ text: said, callers });
  });

  const concerns: Concern[] = [];
  list('concerns').forEach((c: unknown, i: number) => {
    const where = `${id} concerns[${i}]`;
    const r = (c ?? {}) as Record<string, unknown>;
    const kind = typeof r.kind === 'string' ? (r.kind.trim().toLowerCase() as ConcernKind) : null;
    if (!kind || !CONCERN_KINDS.includes(kind)) {
      dropped.push(`${where}: kind must be one of ${CONCERN_KINDS.join(', ')}`);
      return;
    }
    const t = text(r.text, LIMITS.concern);
    if (!t) {
      dropped.push(`${where}: text ${describe(r.text, LIMITS.concern)}`);
      return;
    }
    const line = typeof r.line === 'string' ? r.line.trim().toUpperCase() : '';
    if (!isShownLine(unit, line)) {
      dropped.push(`${where}: line "${r.line}" is not a line of this unit (N… for a shown line, O… for a removed one)`);
      return;
    }
    concerns.push({ kind, text: t, line });
  });

  const out: UnitReview = { breaks, concerns };
  if (e.renamedFrom !== undefined) {
    const from = typeof e.renamedFrom === 'string' ? byId.get(e.renamedFrom) : undefined;
    if (!from || from.status !== 'deleted') dropped.push(`${id}: renamedFrom must be the id of a deleted unit`);
    else if (unit.status !== 'new') dropped.push(`${id}: renamedFrom is only for new units`);
    else out.renamedFrom = from.id;
  }
  return out;
}

function normalizeCaller(raw: string): string {
  const c = raw.trim();
  const at = c.lastIndexOf(':');
  return normalize(c.slice(0, at)).split(sep).join('/') + ':' + Number(c.slice(at + 1));
}
