import { exerciseBySlug } from "./exercises.js";
import type { Muscle, WorkoutLog } from "./types.js";

export type RecoveryLevel = "ready" | "nearly" | "resting";
export type Recovery = Record<Muscle, { percent: number; level: RecoveryLevel }>;

export const MUSCLES: Muscle[] = ["chest", "back", "shoulders", "biceps", "triceps", "quads", "hamstrings", "glutes", "calves", "core"];

const HOUR = 60 * 60 * 1000;

/**
 * A plain estimate, not a measurement.
 * A muscle needs 24 hours plus 6 for each hard set, up to 72. A set where it only helps counts as half.
 */
export function hoursNeeded(sets: number): number {
  return sets <= 0 ? 0 : Math.min(72, 24 + 6 * sets);
}

export function recovery(workouts: WorkoutLog[], now: Date): Recovery {
  const percent = Object.fromEntries(MUSCLES.map((muscle) => [muscle, 100])) as Record<Muscle, number>;
  for (const workout of workouts) {
    const elapsed = (now.getTime() - workoutTime(workout)) / HOUR;
    if (elapsed < 0 || elapsed > 72) continue;
    const sets: Partial<Record<Muscle, number>> = {};
    for (const entry of workout.entries) {
      const exercise = exerciseBySlug[entry.slug];
      const done = entry.sets.filter((set) => set.reps > 0).length;
      if (!exercise || done === 0) continue;
      sets[exercise.muscle] = (sets[exercise.muscle] ?? 0) + done;
      exercise.secondary.forEach((muscle) => { sets[muscle] = (sets[muscle] ?? 0) + done / 2; });
    }
    for (const muscle of MUSCLES) {
      const needed = hoursNeeded(sets[muscle] ?? 0);
      if (needed > 0) percent[muscle] = Math.min(percent[muscle], Math.round(Math.min(1, elapsed / needed) * 100));
    }
  }
  return Object.fromEntries(MUSCLES.map((muscle) => [muscle, { percent: percent[muscle], level: levelOf(percent[muscle]) }])) as Recovery;
}

function levelOf(percent: number): RecoveryLevel {
  if (percent >= 90) return "ready";
  return percent >= 55 ? "nearly" : "resting";
}

/** The save time, unless the session was logged for another day. Then midday of that day. */
export function workoutTime(workout: Pick<WorkoutLog, "performedOn" | "createdAt">): number {
  const saved = Date.parse(workout.createdAt);
  const midday = Date.parse(`${workout.performedOn}T12:00:00`);
  if (!Number.isFinite(saved)) return midday;
  return Math.abs(saved - midday) < 36 * HOUR ? saved : midday;
}
