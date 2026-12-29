import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import hi from "./locales/hi.json";

const stored = localStorage.getItem("aaroh_lang");
const initial = stored === "hi" || stored === "en" ? stored : "en";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi } },
  lng: initial,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export async function setLanguage(locale: "en" | "hi") {
  localStorage.setItem("aaroh_lang", locale);
  document.documentElement.lang = locale === "hi" ? "hi" : "en";
  await i18n.changeLanguage(locale);
}

document.documentElement.lang = initial === "hi" ? "hi" : "en";

export default i18n;
