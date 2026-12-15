// One-rep-max estimates, a percentage table and plate loading. Pure functions, no DOM.

export const BAR_KG = 20;
export const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
export const MAX_REPS = 12;
export const MAX_WEIGHT_KG = 1000;
export const MAX_TARGET_KG = 400;
export const PERCENTS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100] as const;

export type Formula = 'epley' | 'brzycki';

/** Round to the nearest 0.5 kg, the smallest step most gyms load. */
export const toHalf = (x: number) => Math.round(x * 2) / 2;
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Estimated one-rep max in kg from one set. Returns null outside the model:
 * weight 1 to 1000 kg, whole reps 1 to 12. One rep is the weight itself.
 */
export function estimateOneRepMax(weight: number, reps: number, formula: Formula = 'epley'): number | null {
  if (!Number.isFinite(weight) || weight <= 0 || weight > MAX_WEIGHT_KG) return null;
  if (!Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) return null;
  if (reps === 1) return toHalf(weight);
  const raw = formula === 'brzycki' ? (weight * 36) / (37 - reps) : weight * (1 + reps / 30);
  return toHalf(raw);
}

export interface PercentRow {
  percent: number;
  kg: number;
}

/** Working weights for each share of the max, rounded to 0.5 kg. */
export function percentTable(oneRm: number, percents: readonly number[] = PERCENTS): PercentRow[] {
  if (!Number.isFinite(oneRm) || oneRm <= 0) return [];
  return percents.map((percent) => ({ percent, kg: toHalf((oneRm * percent) / 100) }));
}

export interface PlateLoad {
  /** Plate sizes for one side, heaviest first. */
  perSide: number[];
  /** Total on the bar with those plates. */
  loaded: number;
  /** Kilos left over that the available plates cannot make (0 when exact). */
  remainder: number;
}

/**
 * Greedy plate loading for one bar. Works per side, heaviest plate first.
 * Returns null for a target below the bar or above MAX_TARGET_KG.
 */
export function loadPlates(
  target: number,
  bar: number = BAR_KG,
  plates: readonly number[] = PLATES_KG,
): PlateLoad | null {
  if (!Number.isFinite(target) || target < bar || target > MAX_TARGET_KG) return null;
  let side = (target - bar) / 2;
  const perSide: number[] = [];
  for (const plate of [...plates].sort((a, b) => b - a)) {
    while (side + 1e-9 >= plate) {
      perSide.push(plate);
      side = round2(side - plate);
    }
  }
  const loaded = round2(bar + 2 * perSide.reduce((sum, p) => sum + p, 0));
  return { perSide, loaded, remainder: round2(target - loaded) };
}
