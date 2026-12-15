// Year in iron: a recap of one calendar year from what this device saved. Pure, no DOM.
import { LIFTS, personalBests, type Lift, type Session } from '../lift-log/logic';

export interface Best { lift: Lift; kg: number; reps: number; date: string }

export interface Recap {
  year: number;
  /** True for the sample shown when nothing is saved yet. The card says so. */
  example: boolean;
  sessions: number;
  /** Distinct days with a session. */
  days: number;
  /** Kilograms lifted: reps times kg, summed over every set, rounded. */
  tonnage: number;
  bests: Best[];
  /** Classes booked on this device. Bookings are not dated (the timetable repeats weekly), so only the current year has a count. */
  classes: number | null;
}

/** Recap of one year. `currentYear` decides whether bookings can be counted. */
export function recapFor(sessions: Session[], booked: string[], year: number, currentYear: number): Recap {
  const mine = sessions.filter((s) => s.date.startsWith(`${year}-`));
  const tonnage = mine.reduce((t, s) => t + s.sets.reduce((u, set) => u + set.reps * set.kg, 0), 0);
  const bests = LIFTS.flatMap((lift): Best[] => {
    const h = personalBests(mine, lift).heaviest;
    return h ? [{ lift, kg: h.kg, reps: h.reps, date: h.date }] : [];
  });
  return {
    year,
    example: false,
    sessions: mine.length,
    days: new Set(mine.map((s) => s.date)).size,
    tonnage: Math.round(tonnage),
    bests,
    classes: year === currentYear ? booked.length : null,
  };
}

/** The sample for a year, shown only when nothing is saved on the device. */
export function exampleRecap(year: number): Recap {
  return {
    year,
    example: true,
    sessions: 58,
    days: 44,
    tonnage: 212340,
    bests: [
      { lift: 'squat', kg: 150, reps: 3, date: `${year}-03-12` },
      { lift: 'bench', kg: 95, reps: 5, date: `${year}-05-02` },
      { lift: 'deadlift', kg: 180, reps: 1, date: `${year}-09-21` },
      { lift: 'press', kg: 60, reps: 6, date: `${year}-11-08` },
    ],
    classes: 27,
  };
}

export const hasSaved = (sessions: Session[], booked: string[]) => sessions.length > 0 || booked.length > 0;
