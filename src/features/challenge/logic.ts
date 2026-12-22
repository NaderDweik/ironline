// 30-day challenge: one small task a day, ticked off on this device. Dates are local calendar days. Pure, no DOM.

export const LENGTH = 30;
const DAY_MS = 86_400_000;
const KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Calendar day key (YYYY-MM-DD) in local time. Never toISOString(), which is UTC. */
export function dateKey(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The key is a real calendar date (rejects 2026-02-31 and junk). */
export function isDateKey(x: unknown): x is string {
  if (typeof x !== 'string') return false;
  const m = KEY.exec(x);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  return check.getUTCFullYear() === y && check.getUTCMonth() === mo - 1 && check.getUTCDate() === d;
}

const utcOf = (key: string) => {
  const m = KEY.exec(key)!;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

/** The key `n` days after `key` (negative goes back). */
export function addDays(key: string, n: number): string {
  const t = new Date(utcOf(key) + n * DAY_MS);
  return dateKey(new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
}

/** Day number of `today` in the challenge: 1 on the start day. 0 or less before the start, above LENGTH after the end. */
export function dayNumber(start: string, today: string): number {
  return Math.round((utcOf(today) - utcOf(start)) / DAY_MS) + 1;
}

/** Every seventh day is a recovery day: a walk and gentle stretching. */
export const isRecovery = (n: number) => n > 0 && n % 7 === 0;

export interface TrainingTask {
  id: 'squat' | 'push' | 'bridge' | 'row' | 'lunge' | 'plank';
  /** Reps per set in week one; grows a little each week, up to the cap. */
  reps: number;
  /** Only the plank is timed. */
  timed?: boolean;
}

export const TRAINING: TrainingTask[] = [
  { id: 'squat', reps: 8 },
  { id: 'push', reps: 6 },
  { id: 'bridge', reps: 10 },
  { id: 'row', reps: 8 },
  { id: 'lunge', reps: 6 },
  { id: 'plank', reps: 15, timed: true },
];
export const MAX_REPS = 15;
export const MAX_PLANK_SECONDS = 30;

export type Task =
  | { kind: 'rest' }
  | { kind: 'train'; id: TrainingTask['id']; sets: number; amount: number; timed: boolean };

/** The task for day `n`. Recovery days return a rest task. Sets grow from two to three in week three. */
export function taskFor(n: number): Task | null {
  if (n < 1 || n > LENGTH) return null;
  if (isRecovery(n)) return { kind: 'rest' };
  const training = n - 1 - Math.floor((n - 1) / 7); // training days before this one
  const week = Math.floor((n - 1) / 7); // 0 in week one
  const move = TRAINING[training % TRAINING.length];
  const sets = week >= 2 ? 3 : 2;
  const amount = move.timed ? Math.min(MAX_PLANK_SECONDS, 15 + week * 5) : Math.min(MAX_REPS, move.reps + week);
  return { kind: 'train', id: move.id, sets, amount, timed: Boolean(move.timed) };
}

export interface ChallengeState {
  start: string | null;
  done: string[];
}

export const EMPTY: ChallengeState = { start: null, done: [] };

/** Keep only what makes sense: a real start date, and done days inside the 30 days. Anything else is dropped. */
export function parseState(raw: unknown): ChallengeState {
  if (!raw || typeof raw !== 'object') return EMPTY;
  const p = raw as { start?: unknown; done?: unknown };
  if (!isDateKey(p.start)) return EMPTY;
  const start = p.start;
  const last = addDays(start, LENGTH - 1);
  const done = Array.isArray(p.done)
    ? [...new Set(p.done.filter((k): k is string => isDateKey(k) && k >= start && k <= last))].sort()
    : [];
  return { start, done };
}

/** Is `key` ticked. */
export const isDone = (state: ChallengeState, key: string) => state.done.includes(key);

/** Count days in a row, looking back from today (or yesterday while today is still open). Missed recovery days do not break it. */
export function streakAt(state: ChallengeState, today: string): number {
  if (!state.start) return 0;
  const n = dayNumber(state.start, today);
  if (n < 1) return 0;
  const top = Math.min(n, LENGTH);
  let count = 0;
  for (let d = top; d >= 1; d--) {
    const key = addDays(state.start, d - 1);
    if (state.done.includes(key)) {
      count++;
    } else if (d === n) {
      // today is still open: it neither counts nor breaks the streak
      continue;
    } else if (!isRecovery(d)) {
      break;
    }
  }
  return count;
}

/** Can today be ticked: the challenge is running, today is a day inside it. */
export function canTick(state: ChallengeState, today: string): boolean {
  if (!state.start) return false;
  const n = dayNumber(state.start, today);
  return n >= 1 && n <= LENGTH;
}

/** Toggle a day in the done list. Returns a new state; days outside the challenge are ignored. */
export function toggleDay(state: ChallengeState, key: string): ChallengeState {
  if (!state.start || !isDateKey(key)) return state;
  const n = dayNumber(state.start, key);
  if (n < 1 || n > LENGTH) return state;
  const done = state.done.includes(key) ? state.done.filter((k) => k !== key) : [...state.done, key].sort();
  return { start: state.start, done };
}

/** A state for a challenge that starts on `today`. */
export const startOn = (today: string): ChallengeState => ({ start: today, done: [] });
