import type { PlanDay, WorkoutLog } from "./types.js";

const DAY = 24 * 60 * 60 * 1000;

export function dayLabel(day: Pick<PlanDay, "weekday" | "focus">): string {
  return `${day.weekday}:${day.focus}`;
}

function parse(iso: string): number {
  const [year, month, date] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, date);
}

/** Monday of the week that holds this date, as a day number. */
export function weekStart(iso: string): number {
  const time = parse(iso);
  const weekday = (new Date(time).getUTCDay() + 6) % 7;
  return time - weekday * DAY;
}

export function doneThisWeek(workouts: WorkoutLog[], today: string): Set<string> {
  const start = weekStart(today);
  return new Set(workouts.filter((workout) => weekStart(workout.performedOn) === start).map((workout) => workout.dayLabel));
}

/** Weeks in a row with at least one session. The current week never breaks the run before it is over. */
export function weekRun(workouts: WorkoutLog[], today: string): number {
  const weeks = new Set(workouts.map((workout) => weekStart(workout.performedOn)));
  let cursor = weekStart(today);
  if (!weeks.has(cursor)) cursor -= 7 * DAY;
  let run = 0;
  while (weeks.has(cursor)) {
    run += 1;
    cursor -= 7 * DAY;
  }
  return run;
}

/** The session to offer now: today's, or the next one still open. A session done early this week waits until next week. */
export function nextDayIndex(days: PlanDay[], done: Set<string>, weekday: number): number {
  const fromMonday = (value: number) => (value + 6) % 7;
  const wait = (day: PlanDay) => {
    const ahead = (day.weekday - weekday + 7) % 7;
    const thisWeek = fromMonday(day.weekday) >= fromMonday(weekday);
    return ahead + (thisWeek && done.has(dayLabel(day)) ? 7 : 0);
  };
  return days.reduce((best, day, index) => (wait(day) < wait(days[best]) ? index : best), 0);
}

/** Best working weight (or reps, for bodyweight moves) in each of the last weeks. null means the move was not trained. */
export function weeklyTop(slug: string, workouts: WorkoutLog[], today: string, weeks = 8): { value: number | null; unit: "kg" | "reps" }[] {
  const sets = workouts.flatMap((workout) => workout.entries.filter((entry) => entry.slug === slug).flatMap((entry) => entry.sets.filter((set) => set.reps > 0).map((set) => ({ week: weekStart(workout.performedOn), set }))));
  const weighted = sets.some(({ set }) => (set.weightKg ?? 0) > 0);
  const unit = weighted ? "kg" : "reps";
  const current = weekStart(today);
  return Array.from({ length: weeks }, (_, index) => {
    const week = current - (weeks - 1 - index) * 7 * DAY;
    const values = sets.filter((item) => item.week === week).map(({ set }) => (weighted ? set.weightKg ?? 0 : set.reps));
    return { value: values.length > 0 ? Math.max(...values) : null, unit };
  });
}
