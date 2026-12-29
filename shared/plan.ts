import { assessBody } from "./body.js";
import { exercises } from "./exercises.js";
import type { EquipmentChoice, Exercise, Focus, Gear, Pattern, PlanDay, QuizAnswers, SplitId, TrainingPlan } from "./types.js";

const WEEKDAYS: Record<QuizAnswers["daysPerWeek"], number[]> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
};

const FOCUS: Record<QuizAnswers["daysPerWeek"], Focus[]> = {
  2: ["full", "full"],
  3: ["full", "full", "full"],
  4: ["upper", "lower", "upper", "lower"],
  5: ["push", "pull", "legs", "upper", "lower"],
  6: ["push", "pull", "legs", "push", "pull", "legs"],
};

const SPLIT: Record<QuizAnswers["daysPerWeek"], SplitId> = {
  2: "full_body",
  3: "full_body",
  4: "upper_lower",
  5: "ppl_mix",
  6: "ppl",
};

const SLOTS: Record<Focus, Pattern[][]> = {
  full: [
    ["squat", "horizontalPush", "horizontalPull", "hinge", "core", "verticalPull"],
    ["lunge", "verticalPush", "horizontalPull", "glute", "core", "curl"],
  ],
  upper: [
    ["horizontalPush", "horizontalPull", "verticalPush", "verticalPull", "rearDelt", "curl"],
    ["verticalPush", "horizontalPull", "horizontalPush", "triceps", "rearDelt", "core"],
  ],
  lower: [
    ["squat", "hinge", "lunge", "glute", "calf", "core"],
    ["hinge", "lunge", "squat", "glute", "core", "calf"],
  ],
  push: [["horizontalPush", "verticalPush", "sideDelt", "triceps", "rearDelt", "core"]],
  pull: [["verticalPull", "horizontalPull", "curl", "rearDelt", "core", "horizontalPull"]],
  legs: [["squat", "hinge", "lunge", "glute", "calf", "core"]],
};

const FALLBACKS: Record<Pattern, Pattern[]> = {
  squat: ["lunge", "glute"],
  lunge: ["squat", "glute"],
  hinge: ["glute"],
  glute: ["hinge"],
  horizontalPush: ["verticalPush"],
  verticalPush: ["horizontalPush"],
  horizontalPull: ["verticalPull"],
  verticalPull: ["horizontalPull"],
  rearDelt: ["horizontalPull"],
  sideDelt: ["rearDelt"],
  curl: [],
  triceps: ["horizontalPush"],
  calf: [],
  core: [],
};

const COMPOUND = new Set<Pattern>([
  "squat",
  "lunge",
  "hinge",
  "glute",
  "horizontalPush",
  "verticalPush",
  "horizontalPull",
  "verticalPull",
]);

export function kitsFor(choice: EquipmentChoice): Gear[] {
  if (choice === "full_gym") return ["barbell", "dumbbell", "bench", "band", "pullup_bar", "bodyweight"];
  if (choice === "dumbbells") return ["dumbbell", "bench", "band", "bodyweight"];
  return ["bodyweight"];
}

export function canDo(exercise: Exercise, kits: Set<Gear>): boolean {
  return exercise.equipment.every((gear) => gear === "bodyweight" || kits.has(gear));
}

function slotCount(minutes: QuizAnswers["sessionMinutes"]): number {
  if (minutes === 30) return 4;
  if (minutes === 45) return 5;
  return 6;
}

export function dose(answers: Pick<QuizAnswers, "goal" | "experience">, pattern: Pattern): { sets: number; reps: string; restSec: number } {
  const compound = COMPOUND.has(pattern);
  if (answers.goal === "strength" && compound) {
    return { sets: answers.experience === "beginner" ? 3 : 4, reps: "4-6", restSec: 150 };
  }
  if (answers.goal === "strength") return { sets: 3, reps: "8-10", restSec: 90 };
  if (answers.goal === "fat_loss") return { sets: 3, reps: compound ? "10-15" : "12-15", restSec: 60 };
  if (answers.goal === "muscle") {
    return { sets: answers.experience === "intermediate" && compound ? 4 : 3, reps: "8-12", restSec: 90 };
  }
  return { sets: 3, reps: "10-12", restSec: 75 };
}

function rank(exercise: Exercise, answers: QuizAnswers): number {
  let score = 0;
  if (answers.experience === "beginner" && exercise.level === "beginner") score += 5;
  if (answers.experience === "intermediate" && exercise.level === "intermediate") score += 1;
  if (answers.equipment === "full_gym" && exercise.equipment.includes("barbell")) score += 3;
  if (answers.equipment === "dumbbells" && exercise.equipment.includes("dumbbell")) score += 3;
  if (answers.equipment === "bodyweight" && exercise.equipment.every((gear) => gear === "bodyweight")) score += 3;
  return score;
}

function focusSlots(focus: Focus, occurrence: number): Pattern[] {
  const options = SLOTS[focus];
  return options[occurrence % options.length];
}

export function openerSlots(focus: Focus): Pattern[] {
  return SLOTS[focus][0];
}

export function buildPlan(answers: QuizAnswers): TrainingPlan {
  const kits = new Set(kitsFor(answers.equipment));
  const blocked = new Set(answers.limitations);
  const available = exercises.filter(
    (exercise) => canDo(exercise, kits) && !exercise.caution.some((item) => blocked.has(item)),
  );

  const weekUsed = new Set<string>();
  const seenFocus: Partial<Record<Focus, number>> = {};
  const days: PlanDay[] = [];
  const weekdays = WEEKDAYS[answers.daysPerWeek];
  const focuses = FOCUS[answers.daysPerWeek];
  const count = slotCount(answers.sessionMinutes);

  weekdays.forEach((weekday, index) => {
    const focus = focuses[index];
    const occurrence = seenFocus[focus] ?? 0;
    seenFocus[focus] = occurrence + 1;
    const slots = focusSlots(focus, occurrence).slice(0, count);
    const dayUsed = new Set<string>();
    const items: PlanDay["items"] = [];
    const skipped: PlanDay["skipped"] = [];

    for (const slot of slots) {
      const patterns = [slot, ...FALLBACKS[slot]];
      const candidates = available.filter(
        (exercise) => patterns.includes(exercise.pattern) && !dayUsed.has(exercise.slug),
      );
      const fresh = candidates.filter((exercise) => !weekUsed.has(exercise.slug));
      const pool = fresh.length > 0 ? fresh : candidates;
      const chosen = [...pool].sort((a, b) => {
        const patternDelta = patterns.indexOf(a.pattern) - patterns.indexOf(b.pattern);
        if (patternDelta !== 0) return patternDelta;
        return rank(b, answers) - rank(a, answers);
      })[0];

      if (!chosen) {
        skipped.push(slot);
        continue;
      }
      dayUsed.add(chosen.slug);
      weekUsed.add(chosen.slug);
      items.push({ slug: chosen.slug, ...dose(answers, chosen.pattern) });
    }

    days.push({ weekday, focus, items, skipped });
  });

  return {
    split: SPLIT[answers.daysPerWeek],
    days,
    body: assessBody(answers),
  };
}
