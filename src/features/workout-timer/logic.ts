// Interval timer maths: build a schedule, find the position at a time, and list the sound cues. Pure, no DOM.

export type Mode = 'emom' | 'amrap' | 'tabata';

export interface Segment {
  kind: 'work' | 'rest';
  seconds: number;
  /** 1-based round this segment belongs to. */
  round: number;
  /** Total rounds in the workout. */
  rounds: number;
}

export interface Settings {
  mode: Mode;
  /** EMOM: number of intervals. */
  rounds: number;
  /** EMOM: length of one interval in seconds. */
  intervalSec: number;
  /** AMRAP: length of the whole block in minutes. */
  minutes: number;
}

export const LIMITS = {
  rounds: [1, 60],
  intervalSec: [15, 600],
  minutes: [1, 60],
} as const;

export const TABATA = { rounds: 8, workSec: 20, restSec: 10 } as const;

const inRange = (x: number, [lo, hi]: readonly [number, number]) => Number.isInteger(x) && x >= lo && x <= hi;

/**
 * Segments for a workout. Returns null when a setting is outside its limit.
 * EMOM: one work segment per interval. Tabata: 8 x (20 s work, 10 s rest), no rest after the last round.
 * AMRAP: one work block that runs for the whole time cap.
 */
export function buildSchedule(s: Settings): Segment[] | null {
  if (s.mode === 'emom') {
    if (!inRange(s.rounds, LIMITS.rounds) || !inRange(s.intervalSec, LIMITS.intervalSec)) return null;
    return Array.from({ length: s.rounds }, (_, i) => ({
      kind: 'work' as const,
      seconds: s.intervalSec,
      round: i + 1,
      rounds: s.rounds,
    }));
  }
  if (s.mode === 'tabata') {
    const out: Segment[] = [];
    for (let r = 1; r <= TABATA.rounds; r++) {
      out.push({ kind: 'work', seconds: TABATA.workSec, round: r, rounds: TABATA.rounds });
      if (r < TABATA.rounds) out.push({ kind: 'rest', seconds: TABATA.restSec, round: r, rounds: TABATA.rounds });
    }
    return out;
  }
  if (s.mode === 'amrap') {
    if (!inRange(s.minutes, LIMITS.minutes)) return null;
    return [{ kind: 'work', seconds: s.minutes * 60, round: 1, rounds: 1 }];
  }
  return null;
}

export const totalSeconds = (schedule: Segment[]) => schedule.reduce((sum, seg) => sum + seg.seconds, 0);

export interface Position {
  /** Index of the segment being run (the last one once finished). */
  index: number;
  /** Seconds left in that segment, never negative. */
  left: number;
  /** Seconds left in the whole workout. */
  totalLeft: number;
  done: boolean;
}

/** Where the workout is after `elapsed` seconds. Negative time is treated as the start. */
export function positionAt(schedule: Segment[], elapsed: number): Position {
  const total = totalSeconds(schedule);
  const t = Math.max(0, elapsed);
  if (schedule.length === 0 || t >= total) {
    return { index: Math.max(0, schedule.length - 1), left: 0, totalLeft: 0, done: true };
  }
  let start = 0;
  for (let i = 0; i < schedule.length; i++) {
    const end = start + schedule[i].seconds;
    if (t < end) return { index: i, left: end - t, totalLeft: total - t, done: false };
    start = end;
  }
  return { index: schedule.length - 1, left: 0, totalLeft: 0, done: true };
}

export interface Cue {
  /** Workout time in seconds where the cue falls. */
  at: number;
  /** 'tick' = last three seconds of a segment, 'change' = next segment starts, 'done' = finished. */
  kind: 'tick' | 'change' | 'done';
}

/**
 * Cues that fall inside (from, to]. Call it with the previous and the current time so each cue
 * fires once. Ticks sit 3, 2 and 1 seconds before each segment ends.
 */
export function cuesBetween(schedule: Segment[], from: number, to: number): Cue[] {
  const out: Cue[] = [];
  const total = totalSeconds(schedule);
  let end = 0;
  schedule.forEach((seg, i) => {
    end += seg.seconds;
    for (const back of [3, 2, 1]) {
      const at = end - back;
      if (at > from && at <= to && at > 0) out.push({ at, kind: 'tick' });
    }
    const kind: Cue['kind'] = i === schedule.length - 1 ? 'done' : 'change';
    if (end > from && end <= to && end <= total) out.push({ at: end, kind });
  });
  return out;
}
