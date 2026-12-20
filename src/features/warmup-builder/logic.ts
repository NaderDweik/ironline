// Warm-up builder: a general start, gentle work for sore areas, then the moves for the class. Pure, no DOM.

export const DISCIPLINES = ['strength', 'hiit', 'spin', 'boxing', 'mobility'] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export const AREAS = ['shoulders', 'back', 'hips', 'knees', 'wrists'] as const;
export type Area = (typeof AREAS)[number];

export type Phase = 'general' | 'area' | 'specific' | 'finish';

export interface Exercise {
  id: string;
  phase: Phase;
  /** Seconds the step takes, a fixed guide so the countdown can run. */
  seconds: number;
  /** For area steps: the sore area the move is for. */
  areas?: Area[];
  /** For specific steps: the classes it belongs to. */
  disciplines?: Discipline[];
}

export interface Step {
  id: string;
  phase: Phase;
  seconds: number;
  /** The sore area this step is for, when it is an area step. */
  area?: Area;
}

/** The library. Names live in strings.ts under the same ids. Keep moves gentle and general. */
export const EXERCISES: Exercise[] = [
  { id: 'bike', phase: 'general', seconds: 180 },
  { id: 'walk', phase: 'general', seconds: 120 },
  { id: 'wall-slide', phase: 'area', seconds: 45, areas: ['shoulders'] },
  { id: 'band-pull', phase: 'area', seconds: 40, areas: ['shoulders'] },
  { id: 'cat-cow', phase: 'area', seconds: 45, areas: ['back'] },
  { id: 'glute-bridge', phase: 'area', seconds: 45, areas: ['back', 'hips'] },
  { id: 'hip-rock', phase: 'area', seconds: 45, areas: ['hips'] },
  { id: 'bench-squat', phase: 'area', seconds: 45, areas: ['knees'] },
  { id: 'ankle-rock', phase: 'area', seconds: 40, areas: ['knees'] },
  { id: 'wrist-circles', phase: 'area', seconds: 40, areas: ['wrists'] },
  { id: 'skip', phase: 'specific', seconds: 60, disciplines: ['hiit', 'spin'] },
  { id: 'empty-bar', phase: 'specific', seconds: 90, disciplines: ['strength'] },
  { id: 'goblet', phase: 'specific', seconds: 45, disciplines: ['strength'] },
  { id: 'spin-easy', phase: 'specific', seconds: 60, disciplines: ['spin'] },
  { id: 'burpee-step', phase: 'specific', seconds: 60, disciplines: ['hiit'] },
  { id: 'shadow', phase: 'specific', seconds: 60, disciplines: ['boxing'] },
  { id: 'child', phase: 'specific', seconds: 60, disciplines: ['mobility'] },
  { id: 'flow', phase: 'specific', seconds: 90, disciplines: ['mobility'] },
  { id: 'build-up', phase: 'finish', seconds: 60 },
];

/** The general start for each class: a bike or row for effort, a walk for gentle work. */
const GENERAL: Record<Discipline, string> = {
  strength: 'bike',
  hiit: 'bike',
  spin: 'bike',
  boxing: 'bike',
  mobility: 'walk',
};

const isDiscipline = (x: unknown): x is Discipline => (DISCIPLINES as readonly unknown[]).includes(x);
const isArea = (x: unknown): x is Area => (AREAS as readonly unknown[]).includes(x);
const byId = new Map(EXERCISES.map((e) => [e.id, e]));

/**
 * Warm-up steps for a class. Sore areas (unknown values are ignored, repeats count once) get
 * one gentle move each. Short gives about five minutes: general start, up to two area moves,
 * one class move. Full adds every area move, every class move and the build-up rounds.
 * Returns null for an unknown class.
 */
export function buildWarmup(discipline: string, sore: readonly unknown[], full: boolean): Step[] | null {
  if (!isDiscipline(discipline)) return null;
  const steps: Step[] = [];
  const general = byId.get(GENERAL[discipline]);
  if (general) steps.push({ id: general.id, phase: 'general', seconds: general.seconds });

  const areas = [...new Set(sore.filter(isArea))];
  const used = new Set<string>();
  let areaSteps = 0;
  for (const area of areas) {
    if (!full && areaSteps >= 2) break;
    const move = EXERCISES.find((e) => e.phase === 'area' && e.areas?.includes(area) && !used.has(e.id));
    if (!move) continue;
    used.add(move.id);
    steps.push({ id: move.id, phase: 'area', seconds: move.seconds, area });
    areaSteps += 1;
  }

  const specific = EXERCISES.filter((e) => e.phase === 'specific' && e.disciplines?.includes(discipline));
  for (const move of full ? specific : specific.slice(0, 1)) {
    steps.push({ id: move.id, phase: 'specific', seconds: move.seconds });
  }

  if (full) {
    const finish = byId.get('build-up');
    if (finish) steps.push({ id: finish.id, phase: 'finish', seconds: finish.seconds });
  }
  return steps;
}

export const totalSeconds = (steps: Step[]) => steps.reduce((sum, s) => sum + s.seconds, 0);

export interface Position {
  index: number;
  /** Seconds left in the current step. */
  left: number;
  done: boolean;
}

/** Where the countdown is after `elapsed` seconds. */
export function positionAt(steps: Step[], elapsed: number): Position {
  const t = Math.max(0, elapsed);
  let start = 0;
  for (let i = 0; i < steps.length; i++) {
    const end = start + steps[i].seconds;
    if (t < end) return { index: i, left: end - t, done: false };
    start = end;
  }
  return { index: Math.max(0, steps.length - 1), left: 0, done: true };
}
