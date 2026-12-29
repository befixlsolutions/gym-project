import { api } from "./api";

let pending: Promise<CatalogExercise[]> | null = null;

export function loadClientCatalog(): Promise<CatalogExercise[]> {
  if (!pending) {
    pending = api<{ exercises: CatalogExercise[] }>("/api/catalog")
      .then((data) => data.exercises)
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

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
