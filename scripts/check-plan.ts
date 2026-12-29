import { assessBody } from "../shared/body.js";
import { exerciseBySlug } from "../shared/exercises.js";
import { buildPlan } from "../shared/plan.js";
import type { QuizAnswers } from "../shared/types.js";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const base: QuizAnswers = {
  goal: "muscle",
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: "bodyweight",
  experience: "beginner",
  limitations: [],
  sex: "unspecified",
  age: 28,
  heightCm: 170,
  weightKg: 70,
  locale: "en",
};

const bodyweight = buildPlan(base);
assert(bodyweight.days.length === 3, "3 training days");
assert(bodyweight.days.every((day) => day.items.length >= 4), "bodyweight days are filled");
assert(bodyweight.body.bmi === 24.2, `bmi ${bodyweight.body.bmi}`);

const knees = buildPlan({ ...base, limitations: ["knees"], equipment: "full_gym" });
const kneeSlugs = knees.days.flatMap((day) => day.items.map((item) => item.slug));
assert(kneeSlugs.every((slug) => !exerciseBySlug[slug].caution.includes("knees")), "knee-limited plan avoids knee-caution moves");

const screen = assessBody({ goal: "general", daysPerWeek: 3, sex: "unspecified", age: 30, heightCm: 170, weightKg: 58 });
assert(screen.bmi === 20.1, `expected 20.1 got ${screen.bmi}`);
assert(screen.band === "healthy", screen.band);

const youth = assessBody({ ...screen, age: 16, goal: "general", daysPerWeek: 3, sex: "unspecified", heightCm: 170, weightKg: 58 });
assert(youth.band === "youth", "under 18 skips adult BMI labels");
assert(youth.youthNote, "youth note");

const gym = buildPlan({ ...base, equipment: "full_gym", daysPerWeek: 4, sessionMinutes: 60, experience: "intermediate", goal: "strength" });
assert(gym.split === "upper_lower", gym.split);
assert(gym.days[0].items.some((item) => exerciseBySlug[item.slug].equipment.includes("barbell")), "gym plan uses a barbell");

console.log("plan checks passed");
