// Muscle map: which classes train each muscle, read from the timetable, and a few general exercises. Pure, no DOM.
import { classDiscipline, schedule, type ClassKey, type ClassSlot } from '../../site/content';

export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'core', 'quads', 'hamstrings', 'glutes', 'calves'] as const;
export type Muscle = (typeof MUSCLES)[number];

export type Side = 'front' | 'back';
export const SIDES: Side[] = ['front', 'back'];

/** Which side of the figure shows each muscle. Shoulders, arms and calves show on both. */
export const MUSCLE_SIDES: Record<Muscle, Side[]> = {
  chest: ['front'],
  back: ['back'],
  shoulders: ['front', 'back'],
  arms: ['front', 'back'],
  core: ['front'],
  quads: ['front'],
  hamstrings: ['back'],
  glutes: ['back'],
  calves: ['front', 'back'],
};

/** Classes that work each muscle in a real session. */
export const MUSCLE_CLASSES: Record<Muscle, ClassKey[]> = {
  chest: ['barbell', 'strengthLab', 'pads', 'yoga'],
  back: ['barbell', 'powerHour', 'flow', 'yoga'],
  shoulders: ['pads', 'fightCamp', 'strengthLab', 'yoga'],
  arms: ['pads', 'fightCamp', 'powerHour'],
  core: ['fightCamp', 'burn', 'barbell', 'flow'],
  quads: ['climb', 'rhythm', 'barbell', 'strengthLab'],
  hamstrings: ['barbell', 'powerHour', 'flow', 'yoga'],
  glutes: ['strengthLab', 'climb', 'powerHour'],
  calves: ['engine', 'burn', 'rhythm', 'fightCamp'],
};

/** General exercise ids. Names live in strings.ts under the same ids. Keep them gentle and common. */
export const MUSCLE_EXERCISES: Record<Muscle, string[]> = {
  chest: ['incline-push-up', 'floor-press', 'band-press'],
  back: ['band-row', 'chest-row', 'cat-cow'],
  shoulders: ['wall-slide', 'band-pull-apart', 'light-press'],
  arms: ['light-curl', 'bench-dip', 'band-curl'],
  core: ['dead-bug', 'knee-plank', 'side-plank-knees'],
  quads: ['bench-squat', 'goblet-squat', 'split-squat'],
  hamstrings: ['light-rdl', 'hamstring-bridge', 'supported-hinge'],
  glutes: ['glute-bridge', 'step-up', 'clamshell'],
  calves: ['calf-raise', 'ankle-rock', 'light-skip'],
};

export const isMuscle = (x: unknown): x is Muscle => (MUSCLES as readonly unknown[]).includes(x);

/** Timetable slots that train a muscle, in week order (Saturday first) then by start time. */
export function classesFor(muscle: Muscle, slots: ClassSlot[] = schedule): ClassSlot[] {
  const keys = MUSCLE_CLASSES[muscle];
  return slots
    .filter((s) => keys.includes(s.cls))
    .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
}

/** Every class key used by the map must be a real class in the timetable. */
export const unknownClassKeys = (): ClassKey[] =>
  MUSCLES.flatMap((m) => MUSCLE_CLASSES[m]).filter((k) => !(k in classDiscipline));

/** The side to show for a muscle, given the side now on screen: keep it when the muscle is there. */
export function sideFor(muscle: Muscle, current: Side): Side {
  const sides = MUSCLE_SIDES[muscle];
  return sides.includes(current) ? current : sides[0];
}
