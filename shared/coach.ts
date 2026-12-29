import { exerciseBySlug } from "./exercises.js";
import type { Locale, Pattern, PlanDay, Profile, TrainingPlan } from "./types.js";

export type CoachDay = {
  weekday: number;
  focus: PlanDay["focus"];
  open: string;
  work: string;
  close: string;
  /** Moves left out to protect a joint. */
  skipped: Pattern[];
};

/** What GET /api/coach sends. locked counts the days held back from someone without Coach. */
export type CoachNotes = CoachBrief & { locked: number };

export type CoachBrief = {
  week: string;
  food: string;
  days: CoachDay[];
};

function names(day: PlanDay, locale: Locale) {
  return day.items.map((item) => exerciseBySlug[item.slug]).filter((item) => item != null).map((item) => item.name[locale]);
}

export function coachBrief(plan: TrainingPlan, profile: Profile, locale: Locale): CoachBrief {
  const hi = locale === "hi";
  const goalLabel = (hi
    ? { fat_loss: "चर्बी घटाना", muscle: "मांसपेशी", strength: "ताकत", general: "बेहतर महसूस करना" }
    : { fat_loss: "losing fat", muscle: "building muscle", strength: "getting stronger", general: "feeling better" })[profile.goal];
  const days = plan.days.map((day) => {
    const list = names(day, locale);
    const first = list[0] ?? "";
    const last = list[list.length - 1] ?? first;
    const middle = list.slice(1, -1);
    const dose = day.items[0];
    const open = hi
      ? `${first}। ${dose ? `${dose.sets} × ${dose.reps}, फिर ${dose.restSec} सेकंड आराम।` : ""} छोटे मूव बाद के लिए रखें।`
      : `${first}. ${dose ? `${dose.sets} × ${dose.reps}, then rest ${dose.restSec} seconds.` : ""} Leave the small moves for later.`;
    const work = middle.length === 0
      ? (hi ? "बीच में और कुछ नहीं। आज का काम यही एक मूव है।" : "Nothing sits in the middle. That one move is the day.")
      : (hi ? `${middle.join(", ")}। इसी क्रम में करें।` : `${middle.join(", ")}. Keep that order.`);
    const close = first === last
      ? (hi ? "आखिरी रेप के बाद रुक जाएँ।" : "Stop after the last rep.")
      : (hi ? `${last}। इसके बाद सेशन खत्म।` : `${last}. After it, the session is over.`);
    return { weekday: day.weekday, focus: day.focus, open, work, close, skipped: day.skipped };
  });

  const week = hi
    ? `${profile.daysPerWeek} दिन, ${profile.sessionMinutes} मिनट। लक्ष्य ${goalLabel} है, इसलिए डोज़ प्लान में पहले से लिखी है। बाकी दिन आराम करें।`
    : `${profile.daysPerWeek} days, ${profile.sessionMinutes} minutes. The goal is ${goalLabel}, so the doses are already in the plan. Rest on the other days.`;

  const food = foodLine(plan, hi);
  return { week, food, days };
}

function foodLine(plan: TrainingPlan, hi: boolean): string {
  const { proteinG, band } = plan.body;
  const calories = plan.body.calories.toLocaleString("en-IN");
  if (hi) {
    if (band === "youth") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। 18 से कम पर वयस्क लेबल नहीं लगता। हफ़्ता फिर भी यही है।`;
    if (band === "underweight") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। पूरा खाएँ। सेशन को कार्डियो न बनाएँ।`;
    if (band === "overweight" || band === "obesity") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। आराम पूरा लें। सिर्फ़ पसीने के लिए रेप न घटाएँ।`;
    return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। प्लान का यही लक्ष्य काफ़ी है।`;
  }
  if (band === "youth") return `${calories} kcal and ${proteinG} g protein. Under 18, the adult label stays off. The week is still this week.`;
  if (band === "underweight") return `${calories} kcal and ${proteinG} g protein. Eat all of it, and do not turn the session into cardio.`;
  if (band === "overweight" || band === "obesity") return `${calories} kcal and ${proteinG} g protein. Take the full rest. Do not cut reps just to sweat.`;
  return `${calories} kcal and ${proteinG} g protein. That target is enough.`;
}
