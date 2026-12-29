import { exerciseBySlug } from "@shared/exercises";
import type { Locale, Pattern, PlanDay, Profile, TrainingPlan } from "@shared/types";
import { pick } from "../lib";

export type TierId = "desk" | "coach" | "floor";

type Copy = { en: string; hi: string };

export type PriceTier = {
  id: TierId;
  inr: number;
  open: boolean;
  name: Copy;
  period: Copy;
  points: { en: string[]; hi: string[] };
};

export const priceTiers: PriceTier[] = [
  {
    id: "desk",
    inr: 0,
    open: true,
    name: { en: "Desk", hi: "डेस्क" },
    period: { en: "The app you have now.", hi: "यही ऐप, जो अभी आपके पास है।" },
    points: {
      en: [
        "A week from your days, equipment, and joints",
        "The animated figure and every exercise page",
        "Guided sessions, a food log and progress charts",
        "Side-view camera check on squat, push-up, and lunge",
      ],
      hi: [
        "आपके दिन, उपकरण और जोड़ों से बना हफ़्ता",
        "चलता हुआ मॉडल और हर एक्सरसाइज़ का पेज",
        "गाइडेड सेशन, खाने का लॉग और प्रगति के चार्ट",
        "स्क्वाट, पुश-अप और लंज पर साइड-व्यू कैमरा जाँच",
      ],
    },
  },
  {
    id: "coach",
    inr: 799,
    open: true,
    name: { en: "Coach", hi: "कोच" },
    period: { en: "A month, once checkout opens.", hi: "हर महीने, जब चेकआउट खुलेगा।" },
    points: {
      en: [
        "A coach note written from this plan, not a template",
        "Open, work, and close for every training day",
        "The calorie line and what the joint flags removed",
      ],
      hi: [
        "कोच का नोट इसी प्लान से, किसी टेम्पलेट से नहीं",
        "हर ट्रेनिंग दिन की शुरुआत, बीच का काम, और अंत",
        "कैलोरी की लाइन, और जोड़ के झंडे ने क्या हटाया",
      ],
    },
  },
  {
    id: "floor",
    inr: 1499,
    open: false,
    name: { en: "Floor", hi: "फ़्लोर" },
    period: { en: "A month. Not open yet.", hi: "हर महीने। अभी खुला नहीं है।" },
    points: {
      en: [
        "Everything in Coach",
        "The camera check is already in your sessions",
        "This tier is not for sale",
      ],
      hi: [
        "कोच में जो है, वह सब",
        "कैमरा जाँच सेशन में पहले से है",
        "यह प्लान अभी बिकता नहीं",
      ],
    },
  },
];

export type CoachDay = {
  weekday: number;
  focus: PlanDay["focus"];
  open: string;
  work: string;
  close: string;
  watch: string;
};

export type CoachBrief = {
  week: string;
  food: string;
  days: CoachDay[];
};

function names(day: PlanDay, locale: Locale) {
  return day.items.map((item) => exerciseBySlug[item.slug]).filter((item) => item != null).map((item) => pick(item.name, locale));
}

export function coachBrief(plan: TrainingPlan, profile: Profile, locale: Locale, patternName: (pattern: Pattern) => string): CoachBrief {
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
    const watch = day.skipped.length > 0
      ? (hi ? `जोड़ बचाने के लिए हटाया: ${day.skipped.map(patternName).join(", ")}। दर्द हो तो सेट वहीं रोक दें।` : `Left out to protect a joint: ${day.skipped.map(patternName).join(", ")}. If something hurts, stop the set.`)
      : (hi ? "इस दिन से कुछ नहीं हटाया गया। दर्द हो तो सेट वहीं रोक दें।" : "Nothing was left out on this day. If something hurts, stop the set.");
    return { weekday: day.weekday, focus: day.focus, open, work, close, watch };
  });

  const week = hi
    ? `${profile.daysPerWeek} दिन, ${profile.sessionMinutes} मिनट। लक्ष्य ${goalLabel} है, इसलिए डोज़ प्लान में पहले से लिखी है। कोच सातवाँ दिन नहीं जोड़ता।`
    : `${profile.daysPerWeek} days, ${profile.sessionMinutes} minutes. The goal is ${goalLabel}, so the doses are already in the plan. The coach does not add a seventh day.`;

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
