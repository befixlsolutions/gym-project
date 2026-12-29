import { useTranslation } from "react-i18next";
import type { Copy, CopyList, Locale } from "@shared/types";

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

export function todayISO(): string {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function youtubeThumb(id?: string): string | null {
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}
