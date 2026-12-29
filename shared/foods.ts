import type { Copy } from "./types.js";

/**
 * Energy and protein for one serving.
 * Source: Indian Nutrient Databank (INDB), Vijayakumar et al., Current Developments in Nutrition, 2024.
 * https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-
 * The repository does not state a licence. Confirm the terms before a paid launch.
 */
export type Food = { id: string; name: Copy; unit: Copy; proteinG: number; kcal: number };

const bowl = { en: "bowl", hi: "कटोरी" };
const plate = { en: "plate", hi: "प्लेट" };
const glass = { en: "glass", hi: "गिलास" };

export const foods: Food[] = [
  { id: "chicken-curry", name: { en: "Chicken curry", hi: "चिकन करी" }, unit: bowl, proteinG: 29.2, kcal: 320 },
  { id: "boiled-egg", name: { en: "Boiled egg", hi: "उबला अंडा" }, unit: { en: "egg", hi: "अंडा" }, proteinG: 6.7, kcal: 68 },
  { id: "rajma", name: { en: "Rajma", hi: "राजमा" }, unit: bowl, proteinG: 7.1, kcal: 172 },
  { id: "moong-dal", name: { en: "Moong dal", hi: "मूंग दाल" }, unit: bowl, proteinG: 7.4, kcal: 139 },
  { id: "roti", name: { en: "Roti", hi: "रोटी" }, unit: { en: "roti", hi: "रोटी" }, proteinG: 2.1, kcal: 73 },
  { id: "salted-lassi", name: { en: "Salted lassi", hi: "नमकीन लस्सी" }, unit: glass, proteinG: 5.7, kcal: 80 },
  { id: "rice", name: { en: "Boiled rice", hi: "उबले चावल" }, unit: plate, proteinG: 7.8, kcal: 352 },
  { id: "palak-paneer", name: { en: "Palak paneer", hi: "पालक पनीर" }, unit: bowl, proteinG: 11.9, kcal: 230 },
  { id: "matar-paneer", name: { en: "Matar paneer", hi: "मटर पनीर" }, unit: bowl, proteinG: 18.3, kcal: 374 },
  { id: "paneer-tikka", name: { en: "Paneer tikka", hi: "पनीर टिक्का" }, unit: plate, proteinG: 22.4, kcal: 412 },
  { id: "chole", name: { en: "Chole", hi: "छोले" }, unit: bowl, proteinG: 7.3, kcal: 196 },
  { id: "soyabean-curry", name: { en: "Soyabean curry", hi: "सोयाबीन करी" }, unit: bowl, proteinG: 12.5, kcal: 196 },
  { id: "dal-makhani", name: { en: "Dal makhani", hi: "दाल मखनी" }, unit: bowl, proteinG: 11.7, kcal: 262 },
  { id: "sambar", name: { en: "Sambar", hi: "सांभर" }, unit: bowl, proteinG: 8.6, kcal: 249 },
  { id: "fish-curry", name: { en: "Fish curry", hi: "मछली करी" }, unit: bowl, proteinG: 22.3, kcal: 282 },
  { id: "tandoori-fish", name: { en: "Tandoori fish", hi: "तंदूरी मछली" }, unit: { en: "piece", hi: "पीस" }, proteinG: 26.1, kcal: 224 },
  { id: "egg-bhurji", name: { en: "Egg bhurji", hi: "अंडा भुर्जी" }, unit: { en: "egg", hi: "अंडा" }, proteinG: 7.2, kcal: 109 },
  { id: "egg-curry", name: { en: "Egg curry", hi: "अंडा करी" }, unit: bowl, proteinG: 8.2, kcal: 178 },
  { id: "mutton-biryani", name: { en: "Mutton biryani", hi: "मटन बिरयानी" }, unit: plate, proteinG: 15.3, kcal: 396 },
  { id: "vegetable-poha", name: { en: "Vegetable poha", hi: "सब्ज़ी पोहा" }, unit: bowl, proteinG: 4.8, kcal: 177 },
  { id: "vegetable-upma", name: { en: "Vegetable upma", hi: "सब्ज़ी उपमा" }, unit: plate, proteinG: 11.1, kcal: 345 },
  { id: "idli", name: { en: "Idli", hi: "इडली" }, unit: { en: "idli", hi: "इडली" }, proteinG: 1.2, kcal: 34 },
  { id: "masala-dosa", name: { en: "Masala dosa", hi: "मसाला डोसा" }, unit: { en: "dosa", hi: "डोसा" }, proteinG: 6.9, kcal: 345 },
  { id: "paneer-cheela", name: { en: "Paneer cheela", hi: "पनीर चीला" }, unit: { en: "cheela", hi: "चीला" }, proteinG: 24.3, kcal: 436 },
  { id: "khichdi", name: { en: "Khichdi", hi: "खिचड़ी" }, unit: bowl, proteinG: 9.9, kcal: 327 },
  { id: "sprouts-salad", name: { en: "Sprouted moong salad", hi: "अंकुरित मूंग सलाद" }, unit: bowl, proteinG: 4.7, kcal: 77 },
  { id: "peanut-raita", name: { en: "Peanut raita", hi: "मूंगफली रायता" }, unit: bowl, proteinG: 10.5, kcal: 184 },
  { id: "oats-porridge", name: { en: "Oats porridge", hi: "ओट्स दलिया" }, unit: bowl, proteinG: 10.3, kcal: 290 },
];

export const foodById = Object.fromEntries(foods.map((food) => [food.id, food])) as Record<string, Food | undefined>;
