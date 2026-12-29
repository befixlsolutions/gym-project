import { exerciseBySlug } from "./exercises.js";
import type { Exercise, LoggedSet, PlanItem, WorkoutLog } from "./types.js";

/** Moves counted in seconds, not reps. */
const HOLDS: Record<string, [number, number]> = { plank: [20, 45] };

const HEAVY = new Set<Exercise["pattern"]>(["squat", "hinge", "glute"]);

export type Reason = "first" | "up" | "repeat" | "down";
export type Suggestion = {
  weightKg: number;
  reps: number;
  reason: Reason;
  last: LoggedSet[];
};

export function isHold(slug: string): boolean {
  return slug in HOLDS;
}

/** "8-12" to [8, 12]. Holds return seconds. */
export function repRange(item: Pick<PlanItem, "slug" | "reps">): [number, number] {
  const hold = HOLDS[item.slug];
  if (hold) return hold;
  const [low, high] = item.reps.split("-").map(Number);
  return [low, high ?? low];
}

/** Smallest sensible jump: 5 kg for barbell legs and hips, 2.5 kg for everything else. */
export function weightStep(exercise: Exercise): number {
  const barbell = exercise.equipment.includes("barbell") || exercise.slug === "hip-thrust";
  return barbell && HEAVY.has(exercise.pattern) ? 5 : 2.5;
}

export function usesWeight(exercise: Exercise): boolean {
  return exercise.equipment.some((gear) => gear === "barbell" || gear === "dumbbell") || exercise.slug === "hip-thrust";
}

/** Two dumbbells, so the number on the screen is for one hand. */
export function perHand(exercise: Exercise): boolean {
  const single = new Set(["goblet-squat", "one-arm-row", "overhead-triceps-extension"]);
  return exercise.equipment.includes("dumbbell") && !single.has(exercise.slug);
}

export function lastSets(slug: string, workouts: WorkoutLog[]): LoggedSet[] {
  for (const workout of workouts) {
    const done = workout.entries.find((entry) => entry.slug === slug)?.sets.filter((set) => set.reps > 0) ?? [];
    if (done.length > 0) return done;
  }
  return [];
}

/**
 * Double progression. Add reps until every planned set reaches the top of the range, then add weight and start again at the bottom.
 * workouts must be newest first.
 */
export function suggest(item: PlanItem, workouts: WorkoutLog[]): Suggestion {
  const exercise = exerciseBySlug[item.slug];
  const [low, high] = repRange(item);
  const last = lastSets(item.slug, workouts);
  if (last.length === 0) {
    const weightKg = !usesWeight(exercise) ? 0 : exercise.equipment.includes("barbell") ? 20 : 5;
    return { weightKg, reps: low, reason: "first", last };
  }
  const weightKg = Math.max(...last.map((set) => set.weightKg ?? 0));
  const atWeight = last.filter((set) => (set.weightKg ?? 0) === weightKg);
  const fewest = Math.min(...atWeight.map((set) => set.reps));
  const step = weightStep(exercise);
  if (atWeight.length >= item.sets && fewest >= high) {
    if (weightKg > 0) return { weightKg: weightKg + step, reps: low, reason: "up", last };
    return { weightKg: 0, reps: Math.min(100, fewest + (isHold(item.slug) ? 5 : 1)), reason: "up", last };
  }
  if (weightKg > step && Math.max(...atWeight.map((set) => set.reps)) < low) {
    return { weightKg: weightKg - step, reps: low, reason: "down", last };
  }
  return { weightKg, reps: Math.min(high, fewest + 1), reason: "repeat", last };
}

/** Kilograms moved. Dumbbell pairs count both hands. Bodyweight sets add nothing. */
export function volumeKg(entries: WorkoutLog["entries"]): number {
  return Math.round(entries.reduce((total, entry) => {
    const exercise = exerciseBySlug[entry.slug];
    if (!exercise || isHold(entry.slug)) return total;
    const hands = perHand(exercise) ? 2 : 1;
    return total + entry.sets.reduce((sum, set) => sum + (set.weightKg ?? 0) * set.reps * hands, 0);
  }, 0));
}

export type Best = { slug: string; weightKg: number; reps: number };

/** Heaviest set per move that beats everything logged before it. Moves with no history are not counted as bests. */
export function newBests(entries: WorkoutLog["entries"], history: WorkoutLog[]): Best[] {
  const bests: Best[] = [];
  for (const entry of entries) {
    const before = history.flatMap((workout) => workout.entries.filter((item) => item.slug === entry.slug).flatMap((item) => item.sets)).filter((set) => set.reps > 0);
    const now = entry.sets.filter((set) => set.reps > 0);
    if (before.length === 0 || now.length === 0) continue;
    const top = heaviest(now);
    const old = heaviest(before);
    const heavier = (top.weightKg ?? 0) > (old.weightKg ?? 0);
    const longer = (top.weightKg ?? 0) === (old.weightKg ?? 0) && top.reps > old.reps;
    if (heavier || longer) bests.push({ slug: entry.slug, weightKg: top.weightKg ?? 0, reps: top.reps });
  }
  return bests;
}

function heaviest(sets: LoggedSet[]): LoggedSet {
  return sets.reduce((best, set) => {
    const a = set.weightKg ?? 0;
    const b = best.weightKg ?? 0;
    return a > b || (a === b && set.reps > best.reps) ? set : best;
  });
}
