import { doneThisWeek, nextDayIndex, weekRun, weeklyTop } from "../shared/climb.js";
import { exercises } from "../shared/exercises.js";
import { foods } from "../shared/foods.js";
import { isHold, newBests, repRange, suggest, volumeKg } from "../shared/progression.js";
import { hoursNeeded, recovery } from "../shared/recovery.js";
import type { LoggedSet, PlanDay, PlanItem, WorkoutLog } from "../shared/types.js";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}
const sets = (weightKg: number | null, ...reps: number[]): LoggedSet[] => reps.map((count) => ({ weightKg, reps: count }));
const log = (performedOn: string, dayLabel: string, slug: string, done: LoggedSet[]): WorkoutLog => ({
  id: performedOn + slug, performedOn, dayLabel, createdAt: `${performedOn}T10:00:00.000Z`, entries: [{ slug, sets: done }],
});
const goblet: PlanItem = { slug: "goblet-squat", sets: 3, reps: "8-12", restSec: 90 };

/* Suggested weight */
assert(suggest(goblet, []).reason === "first", "no history starts light");
const up = suggest(goblet, [log("2026-12-22", "2:lower", "goblet-squat", sets(12.5, 12, 12, 12))]);
assert(up.reason === "up" && up.weightKg === 15 && up.reps === 8, `every set at the top adds weight, got ${JSON.stringify(up)}`);
const stay = suggest(goblet, [log("2026-12-22", "2:lower", "goblet-squat", sets(12.5, 12, 11, 10))]);
assert(stay.reason === "repeat" && stay.weightKg === 12.5 && stay.reps === 11, "a missed set keeps the weight");
assert(suggest(goblet, [log("2026-12-22", "2:lower", "goblet-squat", sets(12.5, 12, 12))]).reason === "repeat", "a skipped set does not earn more weight");
assert(suggest(goblet, [log("2026-12-22", "2:lower", "goblet-squat", sets(20, 6, 5, 5))]).weightKg === 17.5, "far below the range drops the weight");
const pushups = suggest({ slug: "push-up", sets: 3, reps: "8-12", restSec: 90 }, [log("2026-12-22", "2:upper", "push-up", sets(null, 12, 12, 12))]);
assert(pushups.weightKg === 0 && pushups.reps === 13, "bodyweight moves add reps");
assert(isHold("plank") && repRange({ slug: "plank", reps: "8-12" })[0] === 20, "a plank is timed");

/* Volume and bests */
assert(volumeKg([{ slug: "goblet-squat", sets: sets(15, 10, 10, 10) }]) === 450, "one dumbbell counts once");
assert(volumeKg([{ slug: "dumbbell-rdl", sets: sets(17.5, 12, 12, 11) }]) === 1225, "a pair of dumbbells counts twice");
assert(volumeKg([{ slug: "push-up", sets: sets(null, 12) }]) === 0, "bodyweight adds no load");
const old = [log("2026-12-22", "2:lower", "goblet-squat", sets(12.5, 12))];
assert(newBests([{ slug: "goblet-squat", sets: sets(15, 8) }], old).length === 1, "a heavier set is a best");
assert(newBests([{ slug: "goblet-squat", sets: sets(12.5, 12) }], old).length === 0, "a tie is not a best");
assert(newBests([{ slug: "hip-thrust", sets: sets(50, 8) }], old).length === 0, "a first try is not a best");

/* Recovery */
assert(hoursNeeded(0) === 0 && hoursNeeded(3) === 42 && hoursNeeded(20) === 72, "recovery time grows and stops at 72 hours");
const legs = [log("2026-12-29", "2:lower", "goblet-squat", sets(15, 10, 10, 10))];
const soon = recovery(legs, new Date("2026-12-29T16:00:00.000Z"));
assert(soon.quads.level === "resting" && soon.chest.level === "ready", "trained muscles rest, others do not");
assert(soon.glutes.percent > soon.quads.percent, "helpers recover sooner");
assert(recovery(legs, new Date("2026-12-31T10:00:00.000Z")).quads.level === "ready", "two days clears three sets");

/* The week */
const days = [{ weekday: 1, focus: "upper" }, { weekday: 2, focus: "lower" }, { weekday: 4, focus: "upper" }, { weekday: 5, focus: "lower" }].map((day) => ({ ...day, items: [], skipped: [] })) as unknown as PlanDay[];
const week = [log("2026-12-28", "1:upper", "push-up", sets(null, 10)), log("2026-12-21", "1:upper", "push-up", sets(null, 10)), log("2026-12-14", "1:upper", "push-up", sets(null, 9))];
assert(doneThisWeek(week, "2026-12-29").has("1:upper") && doneThisWeek(week, "2027-01-04").size === 0, "a week runs Monday to Sunday, across the new year");
assert(nextDayIndex(days, doneThisWeek(week, "2026-12-29"), 2) === 1, "Tuesday offers Tuesday");
assert(nextDayIndex(days, new Set(["2:lower"]), 2) === 2, "a finished Tuesday offers Thursday");
assert(nextDayIndex(days, new Set(), 6) === 0, "Saturday offers Monday");
assert(nextDayIndex(days, new Set(["4:upper"]), 3) === 3, "a Thursday done early on Wednesday offers Friday");
assert(nextDayIndex(days, new Set(["1:upper", "2:lower", "4:upper", "5:lower"]), 2) === 0, "a finished week offers next Monday");
assert(nextDayIndex(days, new Set(["1:upper"]), 0) === 0, "Sunday looks ahead to a new Monday");
assert(weekRun(week, "2026-12-29") === 3 && weekRun(week, "2027-01-05") === 3 && weekRun(week, "2027-01-12") === 0, "the run holds until a full week is missed");
const top = weeklyTop("push-up", week, "2026-12-29");
assert(top.length === 8 && top[7].value === 10 && top[5].value === 9 && top[0].value === null && top[0].unit === "reps", "weekly tops line up with weeks");

/* Food */
assert(new Set(foods.map((food) => food.id)).size === foods.length, "food ids are unique");
/* Protein is 4 kcal a gram, so protein alone cannot exceed the total. */
assert(foods.every((food) => food.proteinG * 4 <= food.kcal * 1.02), `impossible protein: ${foods.filter((food) => food.proteinG * 4 > food.kcal * 1.02).map((food) => food.id).join(", ")}`);
assert(exercises.every((exercise) => exercise.cues.en.length === exercise.cues.hi.length), "cues match in both languages");

console.log("training checks passed");
