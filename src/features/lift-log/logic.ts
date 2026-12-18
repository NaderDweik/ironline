// Lift log: validate sessions, find personal bests and build a progress series. Pure, no DOM.
import { estimateOneRepMax } from '../one-rep-max/logic';

export const LIFTS = ['squat', 'bench', 'deadlift', 'press'] as const;
export type Lift = (typeof LIFTS)[number];

export interface SetEntry {
  reps: number;
  kg: number;
}

export interface Session {
  id: string;
  lift: Lift;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  sets: SetEntry[];
}

export const LIMITS = { sets: [1, 10], reps: [1, 30], kg: [0.5, 500], storedSessions: 300 } as const;

export type CheckError = 'lift' | 'date' | 'sets' | 'reps' | 'kg';
export type Checked = { ok: true; session: Omit<Session, 'id'> } | { ok: false; error: CheckError };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Local calendar day for a Date, as YYYY-MM-DD. Never uses UTC, so late evening stays on today. */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** True for a real calendar day in YYYY-MM-DD form that is not after `today`. */
export function isValidDay(value: string, today: string): boolean {
  const m = DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const real = new Date(Date.UTC(y, mo - 1, d));
  if (real.getUTCFullYear() !== y || real.getUTCMonth() !== mo - 1 || real.getUTCDate() !== d) return false;
  return value <= today;
}

const isWhole = (x: number, [lo, hi]: readonly [number, number]) => Number.isInteger(x) && x >= lo && x <= hi;
const isHalf = (x: number, [lo, hi]: readonly [number, number]) =>
  Number.isFinite(x) && x >= lo && x <= hi && Math.round(x * 2) === x * 2;

/** Check a session typed in by a member. Returns the first problem found, or the clean session. */
export function checkSession(input: { lift: string; date: string; sets: SetEntry[] }, today: string): Checked {
  if (!(LIFTS as readonly string[]).includes(input.lift)) return { ok: false, error: 'lift' };
  if (!isValidDay(input.date, today)) return { ok: false, error: 'date' };
  if (!Array.isArray(input.sets) || !isWhole(input.sets.length, LIMITS.sets)) return { ok: false, error: 'sets' };
  for (const s of input.sets) {
    if (!isWhole(s.reps, LIMITS.reps)) return { ok: false, error: 'reps' };
    if (!isHalf(s.kg, LIMITS.kg)) return { ok: false, error: 'kg' };
  }
  return {
    ok: true,
    session: { lift: input.lift as Lift, date: input.date, sets: input.sets.map((s) => ({ reps: s.reps, kg: s.kg })) },
  };
}

/** Best estimated one-rep max in one session, or null when no set is within the estimate's range (1 to 12 reps). */
export function sessionEstimate(session: Pick<Session, 'sets'>): number | null {
  let best: number | null = null;
  for (const s of session.sets) {
    const e = estimateOneRepMax(s.kg, s.reps);
    if (e !== null && (best === null || e > best)) best = e;
  }
  return best;
}

export interface Heaviest {
  kg: number;
  reps: number;
  date: string;
}

export interface Bests {
  heaviest: Heaviest | null;
  estimate: { kg: number; date: string } | null;
}

/** Personal bests for one lift. Ties keep the earliest day. */
export function personalBests(sessions: Session[], lift: Lift): Bests {
  const mine = sessions.filter((s) => s.lift === lift).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let heaviest: Heaviest | null = null;
  let estimate: Bests['estimate'] = null;
  for (const s of mine) {
    for (const set of s.sets) {
      if (!heaviest || set.kg > heaviest.kg) heaviest = { kg: set.kg, reps: set.reps, date: s.date };
    }
    const e = sessionEstimate(s);
    if (e !== null && (!estimate || e > estimate.kg)) estimate = { kg: e, date: s.date };
  }
  return { heaviest, estimate };
}

/** True when a new session beats the best estimate already on record for its lift. */
export function beatsBest(sessions: Session[], candidate: Pick<Session, 'lift' | 'sets'>): boolean {
  const e = sessionEstimate(candidate);
  if (e === null) return false;
  const prior = personalBests(sessions, candidate.lift).estimate;
  return prior === null || e > prior.kg;
}

/** One point per day: the best estimate that day, oldest first. */
export function progressSeries(sessions: Session[], lift: Lift): { date: string; kg: number }[] {
  const byDay = new Map<string, number>();
  for (const s of sessions) {
    if (s.lift !== lift) continue;
    const e = sessionEstimate(s);
    if (e === null) continue;
    byDay.set(s.date, Math.max(e, byDay.get(s.date) ?? 0));
  }
  return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, kg]) => ({ date, kg }));
}

/** Read stored sessions, dropping anything that does not check out. Storage may hold junk. */
export function parseStored(raw: unknown, today: string): Session[] {
  if (!Array.isArray(raw)) return [];
  const out: Session[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 64) continue;
    const checked = checkSession(
      { lift: String(r.lift), date: String(r.date), sets: Array.isArray(r.sets) ? (r.sets as SetEntry[]) : [] },
      today,
    );
    if (checked.ok) out.push({ id: r.id, ...checked.session });
  }
  return out.slice(-LIMITS.storedSessions);
}
