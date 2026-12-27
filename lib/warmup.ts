import {
  calculate,
  type CalculationResult,
  type PlateColorMode,
  type PlateEntry,
} from "./calculator";

export interface WarmupStep {
  /** Percentage of the working weight; 0 means the empty bar. */
  percent: number;
  reps: number;
}

/**
 * Standard ramp to a working weight: empty bar, then 40/60/80/90%.
 * Steps that are not loadable, not above the previous set, or not below
 * the working weight are dropped, so light working weights get a short ramp.
 */
export const WARMUP_STEPS: readonly WarmupStep[] = [
  { percent: 0, reps: 5 },
  { percent: 40, reps: 5 },
  { percent: 60, reps: 3 },
  { percent: 80, reps: 2 },
  { percent: 90, reps: 1 },
];

export interface WarmupSet {
  percent: number;
  /** Suggested reps; null for the working set itself. */
  reps: number | null;
  /** Exact percentage target before rounding to a loadable weight. */
  targetWeight: number;
  /** Plate loading for the rounded, loadable total (result.totalWeight). */
  result: CalculationResult;
  isWorkingSet: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Builds warmup sets up to and including the working weight. Each step is
 * rounded down to the closest weight loadable from the plate inventory, so
 * every set shown can actually be put on the bar.
 */
export function calculateWarmup(
  workingWeight: number,
  barWeight: number,
  inventory: PlateEntry[],
  unit?: string,
  plateColorMode?: PlateColorMode,
  plateColorBase?: string,
): WarmupSet[] {
  if (!Number.isFinite(workingWeight) || workingWeight <= 0) return [];
  if (!Number.isFinite(barWeight) || barWeight < 0) return [];

  const load = (target: number) =>
    calculate(target, barWeight, inventory, undefined, unit, plateColorMode, plateColorBase);

  const working: WarmupSet = {
    percent: 100,
    reps: null,
    targetWeight: workingWeight,
    result: load(workingWeight),
    isWorkingSet: true,
  };
  if (workingWeight <= barWeight) return [working];

  const sets: WarmupSet[] = [];
  let previousTotal = 0;
  for (const step of WARMUP_STEPS) {
    const target = step.percent === 0 ? barWeight : (workingWeight * step.percent) / 100;
    if (target < barWeight || target >= workingWeight) continue;
    const result = load(target);
    // calculate() reports the closest loadable total at or below the target
    // even when the exact target cannot be made.
    const total = round2(result.totalWeight);
    if (total < barWeight || total <= previousTotal || total >= workingWeight) continue;
    sets.push({
      percent: step.percent,
      reps: step.reps,
      targetWeight: round2(target),
      result: { ...result, totalWeight: total },
      isWorkingSet: false,
    });
    previousTotal = total;
  }
  sets.push(working);
  return sets;
}
