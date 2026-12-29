import { exerciseBySlug } from "@shared/exercises";
import type { Locale, PlanDay, Profile, TrainingPlan } from "@shared/types";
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
    period: { en: "Free. This is the app you have.", hi: "मुफ़्त। यही ऐप अभी खुला है।" },
    points: {
      en: [
        "A week from your days, equipment, and joints",
        "The studio animations and the exercise pages",
        "Logging sets and the progress chart",
        "Side-view camera check on squat, push-up, and lunge",
      ],
      hi: [
        "तुम्हारे दिन, उपकरण और जोड़ों से बना हफ़्ता",
        "स्टूडियो के एनिमेशन और एक्सरसाइज़ पेज",
        "सेट लॉग और प्रगति का चार्ट",
        "स्क्वाट, पुश-अप और लंज पर साइड-व्यू कैमरा जाँच",
      ],
    },
  },
  {
    id: "coach",
    inr: 799,
    open: true,
    name: { en: "Coach", hi: "कोच" },
    period: { en: "₹799 a month, when checkout opens.", hi: "₹799 हर महीने, जब चेकआउट खुले।" },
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
    period: { en: "₹1,499 a month. Not open.", hi: "₹1,499 हर महीने। अभी खुला नहीं।" },
    points: {
      en: [
        "Everything in Coach",
        "The camera check is already on the log",
        "This tier is not for sale",
      ],
      hi: [
        "कोच में जो है, वह सब",
        "कैमरा जाँच लॉग पर पहले से है",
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
      ? `${first} से खोलो। ${dose ? `${dose.sets} × ${dose.reps}, फिर ${dose.restSec} सेकंड आराम।` : ""} छोटा काम पहले मत करो।`
      : `Open with ${first}. ${dose ? `${dose.sets} × ${dose.reps}, then rest ${dose.restSec}s.` : ""} Do not start with the small work.`;
    const work = middle.length === 0
      ? (hi ? "बीच में और कुछ नहीं। यही दिन का काम है।" : "Nothing sits in the middle. That move is the day.")
      : (hi ? `फिर ${middle.join(", ")}। वही डोज़, उसी क्रम में।` : `Then ${middle.join(", ")}. Same dose, in that order.`);
    const close = first === last
      ? (hi ? "आखिरी रेप के बाद रुक जाओ।" : "After the last rep, stop.")
      : (hi ? `${last} पर बंद करो। उसके बाद सेशन खत्म।` : `Close on ${last}. After it, the session is over.`);
    const watch = day.skipped.length > 0
      ? (hi ? `जोड़ की वजह से हटा: ${day.skipped.join(", ")}। दर्द हो तो सेट वहीं खत्म।` : `Removed for a joint: ${day.skipped.join(", ")}. If something hurts, the set is over.`)
      : (hi ? "इस दिन कोई पैटर्न नहीं हटा।" : "No pattern was removed on this day.");
    return { weekday: day.weekday, focus: day.focus, open, work, close, watch };
  });

  const week = hi
    ? `${profile.daysPerWeek} दिन, ${profile.sessionMinutes} मिनट। लक्ष्य ${goalLabel} है, इसलिए डोज़ प्लान में पहले से लिखी है। कोच सातवाँ दिन नहीं जोड़ता।`
    : `${profile.daysPerWeek} days, ${profile.sessionMinutes} minutes. The goal is ${goalLabel}, so the doses are already in the plan. The coach does not add a seventh day.`;

  const food = foodLine(plan, hi);
  return { week, food, days };
}

function foodLine(plan: TrainingPlan, hi: boolean): string {
  const { calories, proteinG, band } = plan.body;
  if (hi) {
    if (band === "youth") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। 18 से कम पर वयस्क लेबल नहीं लगता। हफ़्ता फिर भी यही है।`;
    if (band === "underweight") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। सरप्लस खाओ। इस सेशन को कार्डियो मत बनाओ।`;
    if (band === "overweight" || band === "obesity") return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। आराम पूरा लो। पसीने के लिए रेप मत काटो।`;
    return `${calories} किलोकैलोरी और ${proteinG} ग्राम प्रोटीन। प्लान का अंक काफ़ी है।`;
  }
  if (band === "youth") return `${calories} kcal and ${proteinG} g protein. Under 18, the adult label stays off. The week is still this week.`;
  if (band === "underweight") return `${calories} kcal and ${proteinG} g protein. Eat the surplus. Do not turn the session into cardio.`;
  if (band === "overweight" || band === "obesity") return `${calories} kcal and ${proteinG} g protein. Take the full rest. Do not cut reps just to sweat.`;
  return `${calories} kcal and ${proteinG} g protein. The number in the plan is the number.`;
}
