export type Locale = "en" | "hi";

export type Goal = "fat_loss" | "muscle" | "strength" | "general";
export type EquipmentChoice = "full_gym" | "dumbbells" | "bodyweight";
export type Experience = "beginner" | "intermediate";
export type Limitation = "knees" | "shoulders" | "lowerBack" | "wrists";
export type Sex = "female" | "male" | "unspecified";

export type Muscle =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "core";

export type Gear = "barbell" | "dumbbell" | "bench" | "band" | "pullup_bar" | "bodyweight";

export type Pattern =
  | "squat"
  | "lunge"
  | "hinge"
  | "glute"
  | "horizontalPush"
  | "verticalPush"
  | "horizontalPull"
  | "verticalPull"
  | "rearDelt"
  | "sideDelt"
  | "curl"
  | "triceps"
  | "calf"
  | "core";

export type FormCheck = "squat" | "pushup" | "lunge";

export type Copy = { en: string; hi: string };
export type CopyList = { en: string[]; hi: string[] };

export type Exercise = {
  slug: string;
  muscle: Muscle;
  secondary: Muscle[];
  equipment: Gear[];
  pattern: Pattern;
  level: Experience;
  caution: Limitation[];
  /** On-device side-view camera check. Absent means the written cues only. */
  formCheck?: FormCheck;
  youtubeId?: string;
  /** exact = this exercise. pattern = the closest movement family. */
  videoKind?: "exact" | "pattern";
  searchQuery: string;
  name: Copy;
  setup: Copy;
  steps: CopyList;
  cues: CopyList;
  mistakes: CopyList;
};

export type QuizAnswers = {
  goal: Goal;
  daysPerWeek: 2 | 3 | 4 | 5 | 6;
  sessionMinutes: 30 | 45 | 60;
  equipment: EquipmentChoice;
  experience: Experience;
  limitations: Limitation[];
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  locale: Locale;
};

export type BmiBand = "underweight" | "healthy" | "overweight" | "obesity" | "youth";

export type BodyAssessment = {
  bmi: number;
  band: BmiBand;
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  youthNote: boolean;
};

export type Focus = "full" | "upper" | "lower" | "push" | "pull" | "legs";

export type PlanItem = {
  slug: string;
  sets: number;
  reps: string;
  restSec: number;
};

export type PlanDay = {
  weekday: number;
  focus: Focus;
  items: PlanItem[];
  skipped: Pattern[];
};

export type SplitId = "full_body" | "upper_lower" | "ppl_mix" | "ppl";

export type TrainingPlan = {
  split: SplitId;
  days: PlanDay[];
  body: BodyAssessment;
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
};

export type Profile = QuizAnswers & {
  updatedAt: string;
};

export type LoggedSet = {
  weightKg: number | null;
  reps: number;
};

export type LoggedExercise = {
  slug: string;
  sets: LoggedSet[];
};

export type WorkoutLog = {
  id: string;
  performedOn: string;
  dayLabel: string;
  entries: LoggedExercise[];
  createdAt: string;
  durationSec?: number;
};

export type WeightLog = {
  id: string;
  weightKg: number;
  loggedOn: string;
};

export type SubscriptionPlan = "coach";

export type Subscription = {
  plan: SubscriptionPlan;
  active: boolean;
  startedAt: string;
  nextPaymentOn: string;
  cancelledAt?: string;
};

/** One food eaten on one day. foodId is absent for foods the person typed in. */
export type FoodEntry = {
  key: string;
  foodId?: string;
  name: string;
  qty: number;
  proteinG: number;
  kcal: number;
};
