// Coach matcher: rank the coaches by goal, style and time. Built from the real timetable. Pure, no DOM.
import { classDiscipline, schedule, timeOfDay, coachIds, type ClassSlot, type CoachId, type Discipline, type TimeOfDay } from '../../site/content';

export const GOALS = ['strength', 'conditioning', 'boxing', 'mobility'] as const;
export type Goal = (typeof GOALS)[number];

export const STYLES = ['technique', 'intensity', 'gentle'] as const;
export type Style = (typeof STYLES)[number];

export const TIMES: TimeOfDay[] = ['morning', 'midday', 'evening'];

/** Which timetable disciplines answer each goal. */
export const GOAL_DISCIPLINES: Record<Goal, Discipline[]> = {
  strength: ['strength'],
  conditioning: ['hiit', 'spin'],
  boxing: ['boxing'],
  mobility: ['mobility'],
};

/** How each coach runs a session. Editorial, kept beside the matcher rather than in the copy. */
export const COACH_STYLES: Record<CoachId, Style[]> = {
  laith: ['technique'],
  dana: ['intensity'],
  omar: ['technique', 'intensity'],
  sara: ['gentle', 'technique'],
};

export interface Prefs {
  goal?: string;
  style?: string;
  time?: string;
}

export interface CoachProfile {
  id: CoachId;
  disciplines: Discipline[];
  times: TimeOfDay[];
  styles: Style[];
}

export type Reason = 'goal' | 'style' | 'time';

export interface Ranked {
  id: CoachId;
  score: number;
  reasons: Reason[];
}

const WEIGHT: Record<Reason, number> = { goal: 4, style: 3, time: 2 };

const isGoal = (x: unknown): x is Goal => (GOALS as readonly unknown[]).includes(x);
const isStyle = (x: unknown): x is Style => (STYLES as readonly unknown[]).includes(x);
const isTime = (x: unknown): x is TimeOfDay => (TIMES as readonly unknown[]).includes(x);

/** What each coach teaches, and when, read from the timetable. */
export function profileCoaches(slots: ClassSlot[] = schedule): CoachProfile[] {
  return coachIds.map((id) => {
    const mine = slots.filter((s) => s.coach === id);
    return {
      id,
      disciplines: [...new Set(mine.map((s) => classDiscipline[s.cls]))],
      times: [...new Set(mine.map((s) => timeOfDay(s.time)))],
      styles: COACH_STYLES[id],
    };
  });
}

/**
 * Rank the coaches for the visitor's choices. A goal is needed; style and time are optional
 * ('any' or unknown values are ignored). Returns null when there is no valid goal.
 * Scores: goal 4, style 3, time 2. Ties keep the order of the profiles.
 */
export function rankCoaches(prefs: Prefs, profiles: CoachProfile[]): Ranked[] | null {
  if (!isGoal(prefs.goal)) return null;
  const wanted = GOAL_DISCIPLINES[prefs.goal];
  const style = isStyle(prefs.style) ? prefs.style : null;
  const time = isTime(prefs.time) ? prefs.time : null;

  const ranked = profiles.map((p, index) => {
    const reasons: Reason[] = [];
    if (p.disciplines.some((d) => wanted.includes(d))) reasons.push('goal');
    if (style && p.styles.includes(style)) reasons.push('style');
    if (time && p.times.includes(time)) reasons.push('time');
    const score = reasons.reduce((sum, r) => sum + WEIGHT[r], 0);
    return { id: p.id, score, reasons, index };
  });
  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  return ranked.map(({ id, score, reasons }) => ({ id, score, reasons }));
}
