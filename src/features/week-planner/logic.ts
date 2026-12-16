// Week planner: pick one class per training day for a goal, spread across the week. Pure, no DOM.

export type Goal = 'strength' | 'conditioning' | 'mobility';
export type Discipline = 'strength' | 'hiit' | 'spin' | 'boxing' | 'mobility';

/** What a slot needs to be planned. `day` is 0 = Saturday ... 5 = Thursday, as in the timetable. */
export interface Slot {
  id: string;
  day: number;
  time: string;
  dur: number;
  discipline: Discipline;
}

export interface Pick {
  day: number;
  slot: Slot;
}

export interface WeekPlan {
  /** One pick per training day, in day order. */
  picks: Pick[];
  /** Training days the visitor asked for that could not be filled. */
  missing: number;
}

export const GOAL_WEIGHTS: Record<Goal, Record<Discipline, number>> = {
  strength: { strength: 3, hiit: 1, spin: 0.5, boxing: 0.5, mobility: 1 },
  conditioning: { strength: 1, hiit: 3, spin: 2, boxing: 2, mobility: 0.5 },
  mobility: { strength: 1, hiit: 0.5, spin: 1, boxing: 0.5, mobility: 3 },
};

export const MAX_DAYS = 6;
/** Two sessions on back-to-back days are allowed, but less preferred. */
const NEXT_DAY_PENALTY = 0.5;

/**
 * Choose `days` classes, one per day, that suit the goal. Each pick takes the best
 * remaining slot by goal weight, discounted for each class of that discipline already
 * chosen, so the mix stays varied. Returns null for a day count outside 1 to 6.
 */
export function planWeek(slots: Slot[], goal: Goal, days: number): WeekPlan | null {
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return null;
  const weights = GOAL_WEIGHTS[goal];
  if (!weights) return null;

  const picks: Pick[] = [];
  const perDiscipline = new Map<Discipline, number>();
  const usedDays = new Set<number>();

  while (picks.length < days) {
    let best: { slot: Slot; score: number } | null = null;
    for (const slot of slots) {
      if (usedDays.has(slot.day)) continue;
      let score = (weights[slot.discipline] ?? 0) / (1 + (perDiscipline.get(slot.discipline) ?? 0));
      if (usedDays.has(slot.day - 1) || usedDays.has(slot.day + 1)) score *= NEXT_DAY_PENALTY;
      if (
        !best ||
        score > best.score ||
        (score === best.score && (slot.day < best.slot.day || (slot.day === best.slot.day && slot.time < best.slot.time)))
      ) {
        best = { slot, score };
      }
    }
    if (!best) break;
    picks.push({ day: best.slot.day, slot: best.slot });
    usedDays.add(best.slot.day);
    perDiscipline.set(best.slot.discipline, (perDiscipline.get(best.slot.discipline) ?? 0) + 1);
  }

  picks.sort((a, b) => a.day - b.day);
  return { picks, missing: days - picks.length };
}
