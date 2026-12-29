import type { Muscle } from "@shared/types";

/** A move from the free RepDB set. The files arrive at build time through scripts/fetch-media.mjs. */
export type ArtMove = {
  id: string;
  name: string;
  about: string;
  kind: string;
  level: string;
  body: string;
  gear: string;
  primary: string[];
  secondary: string[];
  steps: string[];
  tips: string[];
  start: string;
  peak: string | null;
};

let pending: Promise<ArtMove[]> | null = null;

export function loadArt(): Promise<ArtMove[]> {
  if (!pending) {
    pending = fetch("/repdb/moves.json")
      .then((response) => {
        /* The dev server answers a missing file with index.html. */
        if (!response.ok || !response.headers.get("content-type")?.includes("json")) throw new Error("no art");
        return response.json() as Promise<ArtMove[]>;
      })
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

export const artUrl = (file: string) => `/repdb/img/${file}`;

/** RepDB entries that repeat one of our own 30 moves. The library shows ours, with its full coaching. */
export const coveredByOurs = new Set([
  "squat", "bodyweight-squat", "walking-lunge", "bulgarian-split-squat", "romanian-deadlift", "dumbbell-romanian-deadlift", "hip-thrust",
  "glute-bridge", "bench-press", "db-bench-press", "push-up", "dumbbell-floor-press", "pull-up", "inverted-row", "barbell-row", "single-arm-db-row",
  "dumbbell-shoulder-press", "lateral-raise", "rear-delt-fly", "pike-push-ups", "bicep-curl", "hammer-curl", "overhead-tricep-extension",
  "diamond-push-ups", "plank", "dead-bug", "bird-dog",
]);

const muscleOf: Record<string, Muscle> = {
  "gluteus maximus": "glutes", "gluteus medius": "glutes", abductors: "glutes",
  quadriceps: "quads", "hip flexors": "quads", adductors: "quads",
  hamstrings: "hamstrings",
  "pectoralis major": "chest", "serratus anterior": "chest",
  "latissimus dorsi": "back", rhomboids: "back", trapezius: "back", "erector spinae": "back", "quadratus lumborum": "back", "infraspinatus teres minor": "back",
  "anterior deltoid": "shoulders", "lateral deltoid": "shoulders", "posterior deltoid": "shoulders",
  "biceps brachii": "biceps", brachialis: "biceps", brachioradialis: "biceps", "forearm flexors": "biceps", "forearm extensors": "biceps",
  "triceps brachii": "triceps",
  gastrocnemius: "calves", soleus: "calves", "tibialis anterior": "calves",
  "rectus abdominis": "core", obliques: "core", "transverse abdominis": "core",
};

export function artMuscles(names: string[]): Muscle[] {
  return [...new Set(names.map((name) => muscleOf[name]).filter((muscle): muscle is Muscle => Boolean(muscle)))];
}
