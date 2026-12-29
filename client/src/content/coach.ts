import { COACH_INR } from "@shared/billing";

export type TierId = "desk" | "coach" | "floor";

type Copy = { en: string; hi: string };

export type PriceTier = {
  id: TierId;
  inr: number;
  open: boolean;
  name: Copy;
  /** Coach has none here, because its line depends on whether checkout is open. */
  period?: Copy;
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
    inr: COACH_INR,
    open: true,
    name: { en: "Coach", hi: "कोच" },
    points: {
      en: [
        "Notes written from your own plan, new whenever the plan changes",
        "Open, work, and close for every training day",
        "What was left out of each day to protect your joints",
      ],
      hi: [
        "आपके अपने प्लान से बने नोट, प्लान बदले तो नोट भी नए",
        "हर ट्रेनिंग दिन की शुरुआत, बीच का काम, और अंत",
        "जोड़ बचाने के लिए हर दिन से क्या हटाया गया",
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
