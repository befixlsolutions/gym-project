import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type CatalogExercise = {
  exerciseId: string;
  name: string;
  gifUrl: string;
  bodyParts: string[];
  equipments: string[];
  targetMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
};

type Page = {
  success: boolean;
  meta: { total: number; hasNextPage: boolean; nextCursor?: string };
  data: CatalogExercise[];
};

const BASE = "https://oss.exercisedb.dev/api/v1/exercises";
const bundledPath = path.resolve(import.meta.dirname, "../data/catalog.json");
const cacheFile = process.env.VERCEL
  ? "/tmp/catalog.json"
  : bundledPath;

let cache: CatalogExercise[] | null = null;
let pending: Promise<CatalogExercise[]> | null = null;

async function fetchPage(after?: string): Promise<Page> {
  const url = new URL(BASE);
  url.searchParams.set("limit", "25");
  if (after) url.searchParams.set("after", after);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url);
    if (response.status === 429 || response.status >= 500) {
      await new Promise((resolve) => setTimeout(resolve, 2500 * (attempt + 1)));
      continue;
    }
    if (!response.ok) throw new Error(`ExerciseDB ${response.status}`);
    return response.json() as Promise<Page>;
  }
  throw new Error("ExerciseDB rate limited");
}

/** Same source as the GitHub fitness app: each exercise has an animated gifUrl. */
function readDisk(): CatalogExercise[] | null {
  const paths = process.env.VERCEL ? [bundledPath, cacheFile] : [cacheFile];
  for (const p of paths) {
    try {
      const parsed = JSON.parse(readFileSync(p, "utf8")) as CatalogExercise[];
      if (parsed.length > 0) return parsed;
    } catch {}
  }
  return null;
}

function writeDisk(exercises: CatalogExercise[]) {
  mkdirSync(path.dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(exercises));
}

export function loadCatalog(): Promise<CatalogExercise[]> {
  if (cache) return Promise.resolve(cache);
  const stored = readDisk();
  if (stored && stored.length >= 200) {
    cache = stored;
    return Promise.resolve(stored);
  }
  if (!pending) {
    pending = (async () => {
      const all: CatalogExercise[] = [];
      const seen = new Set<string>();
      let after: string | undefined;
      try {
        for (let page = 0; page < 80; page += 1) {
          const result = await fetchPage(after);
          for (const exercise of result.data) {
            if (seen.has(exercise.exerciseId)) continue;
            seen.add(exercise.exerciseId);
            all.push(exercise);
          }
          console.log(`ExerciseDB page ${page + 1}: ${all.length} animations`);
          if (!result.meta.hasNextPage || !result.meta.nextCursor) break;
          after = result.meta.nextCursor;
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      } catch (error) {
        if (all.length === 0) throw error;
        console.error("ExerciseDB stopped early, using the animations already downloaded");
      }
      cache = all;
      if (all.length > 0) writeDisk(all);
      console.log(`ExerciseDB ready: ${all.length} animated exercises`);
      return all;
    })().catch((error: unknown) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}

export async function catalogExercise(id: string): Promise<CatalogExercise | undefined> {
  const exercises = await loadCatalog();
  return exercises.find((exercise) => exercise.exerciseId === id);
}
