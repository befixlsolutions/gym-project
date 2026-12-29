import { useEffect, useState } from "react";
import type { WorkoutLog } from "@shared/types";
import { api } from "./api";

/** Saved sessions, newest first. null while loading. A failed load reads as no history, so training still works. */
export function useWorkouts(): WorkoutLog[] | null {
  const [workouts, setWorkouts] = useState<WorkoutLog[] | null>(null);
  useEffect(() => {
    let active = true;
    api<{ workouts: WorkoutLog[] }>("/api/workouts")
      .then((data) => { if (active) setWorkouts(data.workouts); })
      .catch(() => { if (active) setWorkouts([]); });
    return () => { active = false; };
  }, []);
  return workouts;
}
