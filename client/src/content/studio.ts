import type { Locale } from "@shared/types";

export const photos = {
  hero: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1600&q=80",
  floor: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80",
  lift: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1200&q=80",
  rope: "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?auto=format&fit=crop&w=1200&q=80",
};

export const mocks = [
  { src: "/mocks/warrior.jpg", board: "#f6c445", alt: "Full-body studio portrait on a mat" },
  { src: "/mocks/studio.jpg", board: "#f4efe6", alt: "Studio portrait, kneeling with arms overhead" },
  { src: "/mocks/pushup.jpg", board: "#d7efe4", alt: "Studio portrait holding a plank on a mat" },
  { src: "/mocks/mat.jpg", board: "#f6d7c8", alt: "Mat, bottle, and a band laid out for a session" },
];

const en = {
  navStudio: "Studio",
  navMethod: "Method",
  navPrograms: "Programs",
  navOffer: "What's included",
  kicker: "Coaching desk · English and Hindi",
  title: "Know the muscle. See the move. Then do the week.",
  lede: "Aaroh writes a training week from your days, your equipment, and the joints you need to protect. Every exercise in the studio plays as an animation before you touch a barbell.",
  browse: "Open the studio",
  start: "Build my week",
  heroNote: "1,500 animated exercises · personal split · calorie screen",
  stats: [
    ["1,500", "Animated exercises from the ExerciseDB library"],
    ["10", "Body parts you can filter before you scroll"],
    ["4", "Programs: muscle, fat loss, strength, general"],
    ["2", "Languages on every screen"],
  ],
  methodKicker: "The method",
  methodTitle: "Four decisions. Then a week you can repeat.",
  method: [
    {
      n: "01",
      title: "The interview",
      body: "Goal, honest days per week, session length, equipment, and any joint you want left alone. Two answers change the whole week: how many days you can train, and what is actually in the room.",
    },
    {
      n: "02",
      title: "The screen",
      body: "BMI is weight divided by height squared. It is a population screen, not body fat. Next to it: a calorie start from the Mifflin–St Jeor equation, and protein around 1.6–1.8 g per kilogram.",
    },
    {
      n: "03",
      title: "The split",
      body: "Two or three days becomes full body. Four days becomes upper and lower. Five and six days become push, pull, and legs. Sets, reps, and rest follow the goal, not a random template.",
    },
    {
      n: "04",
      title: "The floor",
      body: "Open the animation, read the steps, then log the weight and the reps. The account keeps the week, so tomorrow starts where today stopped.",
    },
  ],
  programKicker: "Programs",
  programTitle: "The goal changes the work, not just the headline.",
  programs: [
    {
      name: "Build muscle",
      who: "You want size and you can recover.",
      work: "Compounds at 8–12 reps, about 90 seconds of rest. Intermediate lifters get a fourth set on the big lifts.",
      food: "Calories sit about 250 above maintenance.",
    },
    {
      name: "Lose fat",
      who: "You want the week to keep muscle while the scale moves.",
      work: "10–15 reps, about 60 seconds of rest, still built on squats, hinges, presses, and rows when your joints allow them.",
      food: "Calories sit about 400 under maintenance, and never under a safe floor.",
    },
    {
      name: "Get stronger",
      who: "The number on the bar matters more than the burn.",
      work: "Main lifts at 4–6 reps with about 150 seconds of rest. Accessories stay at 8–10.",
      food: "A small surplus, about 200 calories, so the heavy work has something to recover on.",
    },
    {
      name: "Feel better",
      who: "You want a week you will still be doing in March.",
      work: "10–12 reps, about 75 seconds of rest, three to six days, using only the equipment you own.",
      food: "Calories stay near maintenance. Protein stays in the training range.",
    },
  ],
  weekKicker: "A sample week",
  weekTitle: "Four days, full gym, muscle. This is the shape of the paper.",
  weekNote: "Your week changes when the quiz changes. Knees out means squats and lunges leave. Home dumbbells means the barbell lifts leave.",
  days: [
    ["Monday", "Upper", ["Barbell bench press", "Barbell row", "Overhead press", "Pull-up"]],
    ["Tuesday", "Lower", ["Back squat", "Romanian deadlift", "Walking lunge", "Calf raise"]],
    ["Thursday", "Upper", ["Dumbbell bench press", "One-arm row", "Lateral raise", "Curl"]],
    ["Friday", "Lower", ["Hip thrust", "Dumbbell RDL", "Split squat", "Plank"]],
  ],
  offerKicker: "Why this is worth keeping",
  offerTitle: "A paid plan is a piece of paper with your name on it. This is that paper, plus the animations.",
  offerBody: "There is no checkout on this desk yet. The work inside is the work people pay a coach to write down: the split, the sets, the rest, and a reason to skip a lift.",
  offer: [
    ["A split that matches the week you actually have", "Two days is not a chopped-up six-day bodybuilding plan."],
    ["Equipment you can point at", "Full gym, dumbbells and a bench, or bodyweight. Missing gear is not assigned."],
    ["A joint filter with a plain meaning", "Knees, shoulders, lower back, or wrists remove moves that often irritate them. Pain still means stop."],
    ["1,500 movements you can watch", "Each card is an ExerciseDB animation with steps, target muscle, and equipment."],
    ["A log that stays on the account", "Weight, reps, and body weight follow the email, not one browser tab."],
    ["Both languages", "The desk, the quiz, and the coaching copy switch between English and Hindi."],
  ],
  faqKicker: "Before you start",
  faqTitle: "Straight answers.",
  faq: [
    ["Do I need a gym membership?", "No. Choose bodyweight or dumbbells and the week is built from those. A full gym unlocks the barbell and the pull-up bar."],
    ["Why do some animations look like drawings?", "The free ExerciseDB tier is a 180p illustrated GIF for each exercise. We keep the frame close to that size so the line stays sharp. The studio portraits are a separate library, from Pexels."],
    ["Is the BMI a diagnosis?", "No. It does not separate muscle from fat. Athletes can read high. Under 18, the adult label is withheld. It is a starting screen next to calories and protein."],
    ["Will the camera tell me if my squat is right?", "On the log, for squat, push-up, and lunge. Stand side-on. The picture stays on the device and is not a medical check. If the camera is off, the written cues still work."],
  ],
  photoCredit: "Studio portraits from Pexels. Gym photographs from Unsplash. Exercise animations from AscendAPI ExerciseDB, for non-commercial use.",
};

const hi: typeof en = {
  navStudio: "स्टूडियो",
  navMethod: "तरीका",
  navPrograms: "प्रोग्राम",
  navOffer: "क्या मिलता है",
  kicker: "कोचिंग डेस्क · अंग्रेज़ी और हिंदी",
  title: "मांसपेशी जानो। मूव देखो। फिर हफ्ता करो।",
  lede: "आरोह आपके दिन, उपकरण और जिन जोड़ों को बचाना है, उनसे ट्रेनिंग का हफ्ता लिखता है। स्टूडियो की हर एक्सरसाइज़ बार छूने से पहले एनिमेशन में चलती है।",
  browse: "स्टूडियो खोलें",
  start: "मेरा हफ्ता बनाएँ",
  heroNote: "1,500 एनिमेटेड एक्सरसाइज़ · निजी स्प्लिट · कैलोरी स्क्रीन",
  stats: [
    ["1,500", "ExerciseDB लाइब्रेरी की एनिमेटेड एक्सरसाइज़"],
    ["10", "बॉडी पार्ट, स्क्रॉल से पहले फ़िल्टर"],
    ["4", "प्रोग्राम: मांसपेशी, चर्बी, ताकत, सामान्य"],
    ["2", "हर स्क्रीन पर भाषाएँ"],
  ],
  methodKicker: "तरीका",
  methodTitle: "चार फ़ैसले। फिर एक हफ्ता जिसे दोहराया जा सके।",
  method: [
    {
      n: "01",
      title: "बातचीत",
      body: "लक्ष्य, हफ्ते के ईमानदार दिन, सेशन की लंबाई, उपकरण, और कोई जोड़ जिसे छोड़ना है। दो जवाब पूरा हफ्ता बदल देते हैं: आप कितने दिन ट्रेन कर सकते हैं, और कमरे में असल में क्या है।",
    },
    {
      n: "02",
      title: "स्क्रीन",
      body: "BMI वज़न को ऊँचाई के वर्ग से भाग है। यह जनसंख्या की स्क्रीन है, शरीर की चर्बी नहीं। साथ में Mifflin–St Jeor से कैलोरी की शुरुआत, और लगभग 1.6–1.8 ग्राम प्रोटीन प्रति किलो।",
    },
    {
      n: "03",
      title: "स्प्लिट",
      body: "दो या तीन दिन फुल बॉडी बनते हैं। चार दिन अपर और लोअर। पाँच और छह दिन पुश, पुल और लेग्स। सेट, रेप और आराम लक्ष्य से आते हैं, किसी रैंडम टेम्पलेट से नहीं।",
    },
    {
      n: "04",
      title: "फर्श",
      body: "एनिमेशन खोलो, कदम पढ़ो, फिर वज़न और रेप लिखो। खाता हफ्ता रखता है, इसलिए कल वहीं से शुरू होता है जहाँ आज रुका।",
    },
  ],
  programKicker: "प्रोग्राम",
  programTitle: "लक्ष्य काम बदलता है, सिर्फ़ शीर्षक नहीं।",
  programs: [
    {
      name: "मांसपेशी",
      who: "साइज़ चाहिए और रिकवरी हो सकती है।",
      work: "कंपाउंड 8–12 रेप, लगभग 90 सेकंड आराम। मध्यम स्तर पर बड़े लिफ्ट का चौथा सेट।",
      food: "कैलोरी मेंटेनेंस से लगभग 250 ऊपर।",
    },
    {
      name: "चर्बी घटाना",
      who: "तराजू हिले और मांसपेशी बनी रहे।",
      work: "10–15 रेप, लगभग 60 सेकंड आराम। जोड़ अनुमति दें तो स्क्वाट, हिंज, प्रेस और रो बने रहते हैं।",
      food: "कैलोरी मेंटेनेंस से लगभग 400 नीचे, एक सुरक्षित सीमा से नीचे नहीं।",
    },
    {
      name: "ताकत",
      who: "जलन से ज़्यादा बार का नंबर मायने रखता है।",
      work: "मुख्य लिफ्ट 4–6 रेप, लगभग 150 सेकंड आराम। सहायक काम 8–10।",
      food: "लगभग 200 कैलोरी का छोटा सरप्लस, ताकि भारी काम की रिकवरी हो।",
    },
    {
      name: "बेहतर महसूस करना",
      who: "एक हफ्ता जो मार्च में भी चल रहा हो।",
      work: "10–12 रेप, लगभग 75 सेकंड आराम, तीन से छह दिन, सिर्फ़ वही उपकरण जो आपके पास है।",
      food: "कैलोरी मेंटेनेंस के पास। प्रोटीन ट्रेनिंग रेंज में।",
    },
  ],
  weekKicker: "एक नमूना हफ्ता",
  weekTitle: "चार दिन, पूरा जिम, मांसपेशी। कागज़ का आकार ऐसा होता है।",
  weekNote: "क्विज़ बदलते ही हफ्ता बदलता है। घुटने बाहर का मतलब स्क्वाट और लंज हटेंगे। घर के डंबल का मतलब बैर्बेल लिफ्ट हटेंगी।",
  days: [
    ["सोमवार", "अपर", ["बैर्बेल बेंच प्रेस", "बैर्बेल रो", "ओवरहेड प्रेस", "पुल-अप"]],
    ["मंगलवार", "लोअर", ["बैक स्क्वाट", "रोमानियन डेडलिफ्ट", "वॉकिंग लंज", "कार्फ रेज़"]],
    ["गुरुवार", "अपर", ["डंबल बेंच प्रेस", "वन-आर्म रो", "लेटरल रेज़", "कर्ल"]],
    ["शुक्रवार", "लोअर", ["हिप थ्रस्ट", "डंबल आरडीएल", "स्प्लिट स्क्वाट", "प्लैंक"]],
  ],
  offerKicker: "इसे रखने लायक क्यों है",
  offerTitle: "पेड प्लान आपके नाम का एक कागज़ होता है। यह वही कागज़ है, एनिमेशन के साथ।",
  offerBody: "इस डेस्क पर अभी चेकआउट नहीं है। अंदर का काम वही है जिसके लिए लोग कोच को पैसे देते हैं: स्प्लिट, सेट, आराम, और किसी लिफ्ट को छोड़ने की वजह।",
  offer: [
    ["एक स्प्लिट जो आपके असली हफ्ते से मेल खाए", "दो दिन, छह दिन के बॉडीबिल्डिंग प्लान का कटा टुकड़ा नहीं है।"],
    ["उपकरण जिसकी ओर उँगली रख सको", "पूरा जिम, डंबल और बेंच, या बॉडीवेट। जो गियर नहीं है, वह असाइन नहीं होता।"],
    ["जोड़ का फ़िल्टर, साफ़ मतलब के साथ", "घुटने, कंधे, कमर या कलाई उन मूव को हटाते हैं जो अक्सर उन्हें परेशान करते हैं। दर्द हो तो रुकें।"],
    ["1,500 मूवमेंट जिन्हें देखा जा सके", "हर कार्ड ExerciseDB का एनिमेशन है, कदम, टारगेट मांसपेशी और उपकरण के साथ।"],
    ["एक लॉग जो खाते पर रहे", "वज़न, रेप और शरीर का वज़न ईमेल के साथ रहते हैं, एक ब्राउज़र टैब के साथ नहीं।"],
    ["दोनों भाषाएँ", "डेस्क, क्विज़ और कोचिंग कॉपी अंग्रेज़ी और हिंदी में बदलती है।"],
  ],
  faqKicker: "शुरू करने से पहले",
  faqTitle: "सीधे जवाब।",
  faq: [
    ["क्या जिम की मेंबरशिप ज़रूरी है?", "नहीं। बॉडीवेट या डंबल चुनो और हफ्ता उन्हीं से बनेगा। पूरा जिम बैर्बेल और पुल-अप बार खोलता है।"],
    ["कुछ एनिमेशन चित्र जैसे क्यों हैं?", "ExerciseDB का मुफ़्त स्तर हर एक्सरसाइज़ का 180p चित्रित GIF है। फ़्रेम को उसी आकार के पास रखते हैं ताकि लाइन तेज़ रहे। स्टूडियो पोर्ट्रेट अलग लाइब्रेरी से हैं, Pexels से।"],
    ["क्या BMI जाँच है?", "नहीं। यह मांसपेशी और चर्बी को अलग नहीं करता। एथलीट का अंक ऊँचा आ सकता है। 18 से कम पर वयस्क लेबल नहीं लगता। यह कैलोरी और प्रोटीन के साथ एक शुरुआती स्क्रीन है।"],
    ["क्या कैमरा बताएगा कि स्क्वाट सही है?", "लॉग पर, स्क्वाट, पुश-अप और लंज के लिए। साइड से खड़े हो। तस्वीर डिवाइस पर रहती है और यह इलाज नहीं है। कैमरा बंद हो तो लिखे संकेत चलते हैं।"],
  ],
  photoCredit: "स्टूडियो पोर्ट्रेट Pexels से। जिम की तस्वीरें Unsplash से। एक्सरसाइज़ एनिमेशन AscendAPI ExerciseDB से, गैर-व्यावसायिक उपयोग के लिए।",
};

export function studioCopy(locale: Locale) {
  return locale === "hi" ? hi : en;
}

export const quizNotes = {
  en: [
    "This answer changes the rep range, the rest, and whether calories go up or down.",
    "Days pick the split. Session length picks how many exercises survive the cut.",
    "Equipment removes lifts you cannot do. A joint limit removes moves that often irritate that area.",
    "Height and weight make the BMI screen and the calorie start. Under 18, the adult label stays off.",
  ],
  hi: [
    "यह जवाब रेप रेंज, आराम, और कैलोरी ऊपर जाए या नीचे, यह बदलता है।",
    "दिन स्प्लिट चुनते हैं। सेशन की लंबाई तय करती है कि कितनी एक्सरसाइज़ बचेंगी।",
    "उपकरण उन लिफ्ट को हटाता है जो आप कर नहीं सकते। जोड़ की सीमा उन मूव को हटाती है जो उस जगह को अक्सर परेशान करते हैं।",
    "ऊँचाई और वज़न BMI स्क्रीन और कैलोरी की शुरुआत बनाते हैं। 18 से कम पर वयस्क लेबल नहीं लगता।",
  ],
};
