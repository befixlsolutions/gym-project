import { useTranslation } from "react-i18next";
import { isHold, repRange } from "@shared/progression";
import type { Copy, CopyList, Locale, PlanItem } from "@shared/types";

export function useLocale(): Locale {
  const { i18n } = useTranslation();
  return i18n.language.startsWith("hi") ? "hi" : "en";
}

export function pick(copy: Copy, locale: Locale): string {
  return copy[locale];
}

export function pickList(copy: CopyList, locale: Locale): string[] {
  return copy[locale];
}

export function toISO(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function shortDate(iso: string, locale: Locale): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
}

export function number(value: number): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: 1 });
}

/** "3 sets of 8 to 12", or seconds for a hold. */
export function useDose() {
  const { t } = useTranslation();
  return (item: Pick<PlanItem, "slug" | "sets" | "reps">) => {
    const [low, high] = repRange(item);
    return t(isHold(item.slug) ? "dose.hold" : "dose.reps", { sets: item.sets, low, high });
  };
}
