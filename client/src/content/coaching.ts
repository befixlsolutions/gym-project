import { exercises } from "@shared/exercises";
import { dose, openerSlots } from "@shared/plan";
import type { Exercise, Focus, Goal, Locale, Pattern } from "@shared/types";

const NEXT: Record<Pattern, Pattern[]> = {
  squat: ["hinge", "lunge", "calf"],
  lunge: ["hinge", "glute", "calf"],
  hinge: ["glute", "core", "calf"],
  glute: ["core", "calf"],
  horizontalPush: ["horizontalPull", "triceps", "sideDelt"],
  verticalPush: ["sideDelt", "triceps", "rearDelt"],
  horizontalPull: ["curl", "rearDelt", "core"],
  verticalPull: ["horizontalPull", "curl"],
  sideDelt: ["rearDelt", "triceps"],
  rearDelt: ["curl", "core"],
  curl: ["core"],
  triceps: ["core"],
  calf: ["core"],
  core: [],
};

const DAYS: Record<Pattern, Focus[]> = {
  squat: ["full", "lower", "legs"],
  lunge: ["full", "lower", "legs"],
  hinge: ["full", "lower", "legs"],
  glute: ["lower", "legs", "full"],
  horizontalPush: ["full", "upper", "push"],
  verticalPush: ["upper", "push", "full"],
  horizontalPull: ["full", "upper", "pull"],
  verticalPull: ["pull", "upper", "full"],
  sideDelt: ["push", "upper"],
  rearDelt: ["pull", "push", "upper"],
  curl: ["pull", "upper"],
  triceps: ["push", "upper"],
  calf: ["lower", "legs"],
  core: ["full", "upper", "lower"],
};

const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];

export function nextExercises(exercise: Exercise): Exercise[] {
  const picked: Exercise[] = [];
  for (const pattern of NEXT[exercise.pattern]) {
    const match = exercises.find((item) => item.pattern === pattern && item.slug !== exercise.slug && item.caution.every((flag) => !exercise.caution.includes(flag)));
    const fallback = exercises.find((item) => item.pattern === pattern && item.slug !== exercise.slug);
    const choice = match ?? fallback;
    if (choice && !picked.some((item) => item.slug === choice.slug)) picked.push(choice);
    if (picked.length === 3) break;
  }
  return picked;
}

export function sessionDays(exercise: Exercise): Focus[] {
  return DAYS[exercise.pattern];
}

export function sampleSession(exercise: Exercise): { focus: Focus; steps: Exercise[] } {
  const focus = sessionDays(exercise)[0];
  const steps: Exercise[] = [];
  for (const pattern of openerSlots(focus)) {
    const chosen = pattern === exercise.pattern
      ? exercise
      : exercises.find((item) => item.pattern === pattern);
    if (chosen && !steps.some((item) => item.slug === chosen.slug)) steps.push(chosen);
  }
  if (!steps.some((item) => item.slug === exercise.slug)) steps.push(exercise);
  if (exercise.pattern === "core") {
    const end = steps.findIndex((item) => item.slug === exercise.slug);
    return { focus, steps: steps.slice(0, end + 1) };
  }
  return { focus, steps };
}

export function goalDoses(exercise: Exercise) {
  return goals.map((goal) => ({ goal, ...dose({ goal, experience: exercise.level }, exercise.pattern) }));
}

const orderCopy: Record<Pattern, { en: string; hi: string }> = {
  squat: {
    en: "First or second lift of the day, after a few easy warm-up sets. Do not leave it until you are tired.",
    hi: "दिन की पहली या दूसरी लिफ्ट, कुछ हल्के वार्म-अप सेट के बाद। थकने तक के लिए मत छोड़ो।",
  },
  lunge: {
    en: "After the main squat, or in its place when a bar squat is not in the plan.",
    hi: "मुख्य स्क्वाट के बाद, या उसकी जगह जब बार स्क्वाट प्लान में न हो।",
  },
  hinge: {
    en: "After squats on a lower day. If knees are limited, this can open the day instead.",
    hi: "लोअर दिन पर स्क्वाट के बाद। घुटने सीमित हों तो यही दिन की शुरुआत हो सकती है।",
  },
  glute: {
    en: "After the hinge, while the hips are warm and the lower back is not yet cooked.",
    hi: "हिंज के बाद, जब कूल्हे गर्म हों और कमर अभी थकी न हो।",
  },
  horizontalPush: {
    en: "First press of an upper or push day. Pair it with a row before you touch isolation work.",
    hi: "अपर या पुश दिन की पहली प्रेस। आइसोलेशन से पहले इसे रो के साथ जोड़ो।",
  },
  verticalPush: {
    en: "After the horizontal press. Stop the set if the shoulder pinches overhead.",
    hi: "हॉरिजॉन्टल प्रेस के बाद। कंधे में ऊपर चुभन हो तो सेट रोक दो।",
  },
  horizontalPull: {
    en: "Same day as the press, ideally the very next slot, so the shoulders stay balanced.",
    hi: "प्रेस वाले ही दिन, हो सके तो अगले ही स्लॉट में, ताकि कंधे संतुलित रहें।",
  },
  verticalPull: {
    en: "Open the pull day with this, or place it right after the row.",
    hi: "पुल दिन की शुरुआत इससे करो, या रो के ठीक बाद रखो।",
  },
  sideDelt: {
    en: "After the presses, with a light weight. This is not a place to swing.",
    hi: "प्रेस के बाद, हल्के वज़न के साथ। यहाँ झूलने की जगह नहीं।",
  },
  rearDelt: {
    en: "Late in the session, after the big pulls or presses.",
    hi: "सेशन के अंत में, बड़ी पुल या प्रेस के बाद।",
  },
  curl: {
    en: "Last arm movement, after the back work, never before the rows.",
    hi: "आखिरी बाजू का काम, बैक वर्क के बाद, रो से पहले कभी नहीं।",
  },
  triceps: {
    en: "Last press variation, after the compounds.",
    hi: "आखिरी प्रेस वैरिएशन, कंपाउंड के बाद।",
  },
  calf: {
    en: "End of a lower or legs day. The calves are fresh enough then, and they do not spoil the squat.",
    hi: "लोअर या लेग्स दिन के अंत में। तब पिंडलियाँ ताज़ा होती हैं और स्क्वाट नहीं बिगड़ता।",
  },
  core: {
    en: "Close the session. It should make the trunk tired, not the spine angry.",
    hi: "सेशन यहीं खत्म करो। धड़ थके, रीढ़ नाराज़ न हो।",
  },
};

export function orderLine(exercise: Exercise, locale: Locale): string {
  return orderCopy[exercise.pattern][locale];
}

export function bmiNotes(exercise: Exercise, locale: Locale): { band: "underweight" | "healthy" | "overweight" | "obesity"; body: string }[] {
  const joints = exercise.caution;
  const sensitive = joints.length > 0;
  if (locale === "hi") {
    return [
      {
        band: "underweight",
        body: "इसे थकान के लिए नहीं, ताकत के लिए करो। फॉर्म साफ़ रहे तो वज़न बढ़ाओ। प्लान का कैलोरी सरप्लस साथ में रखो। यह मूव कार्डियो फिनिशर नहीं है।",
      },
      {
        band: "healthy",
        body: "पूरा रेंज जो तुम नियंत्रित कर सको। नीचे दिए लक्ष्य वाले सेट और आराम काफी हैं। आखिरी रेप पहले जैसा दिखे, तभी रुकना सही है।",
      },
      {
        band: "overweight",
        body: sensitive
          ? "नीचे आना लगभग तीन सेकंड का रखो। पूरा आराम लो। इस मूव पर जोड़ की चेतावनी है, इसलिए गहराई से पहले रेंज छोटा रखो और वज़न बाद में।"
          : "नीचे आना लगभग तीन सेकंड का रखो। सेटों के बीच पूरा आराम लो ताकि अगला सेट साफ़ हो, जल्दी जल्दी नहीं।",
      },
      {
        band: "obesity",
        body: sensitive
          ? "पहले आसान वैरिएशन लो, जो अगली सूची में बॉडीवेट या कम चेतावनी वाला हो। छोटी रेंज, कोई उछाल नहीं। जोड़ शिकायत करे तो सेट खत्म।"
          : "छोटी रेंज से शुरू करो और हर रेप को रोककर करो। उछाल नहीं। साँस रुकने लगे या जोड़ बोले तो वहीं बंद करो।",
      },
    ];
  }
  return [
    {
      band: "underweight",
      body: "Use this to get stronger, not to burn out. Add load only when the last rep still looks like the first, and eat the surplus from your plan. It is not a cardio finisher.",
    },
    {
      band: "healthy",
      body: "Use the full range you can own. The goal doses below are enough. The set is done when the last rep still matches the first.",
    },
    {
      band: "overweight",
      body: sensitive
        ? "Lower for about three seconds and take the full rest. This move carries a joint caution, so shorten the range before you add weight."
        : "Lower for about three seconds and take the full rest so the next set is clean, not rushed.",
    },
    {
      band: "obesity",
      body: sensitive
        ? "Start with an easier cousin from the next-exercise list, preferably bodyweight. Smaller range, no bounce. If a joint complains, the set is over."
        : "Start with a smaller range and pause each rep. No bounce. Stop if breathing falls apart or a joint speaks up.",
    },
  ];
}
