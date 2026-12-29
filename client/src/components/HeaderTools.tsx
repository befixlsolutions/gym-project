import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import { useAuth } from "../auth";
import { setLanguage } from "../i18n";
import { useLocale } from "../lib";
import { ThemeButton, useTheme } from "../theme";

export function HeaderCluster({ onDark = false }: { onDark?: boolean }) {
  const locale = useLocale();
  return (
    <div className="flex shrink-0 items-center gap-2">
      <ThemeButton locale={locale} />
      <LanguageToggle onDark={onDark} />
      <AccountMenu onDark={onDark} />
    </div>
  );
}

function LanguageToggle({ onDark }: { onDark: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const menuSurface = useMenuSurface();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useDismiss(open, () => setOpen(false), ref);

  async function choose(next: "en" | "hi") {
    setOpen(false);
    if (next === locale) return;
    await setLanguage(next);
    if (session?.profile) {
      await api("/api/profile/locale", { method: "PATCH", body: JSON.stringify({ locale: next }) }).catch(() => undefined);
    }
  }

  return (
    <div ref={ref} className="relative flex items-center gap-1">
      <div className={`flex rounded-full border p-0.5 text-sm ${onDark ? "border-white/25" : "border-line bg-panel"}`} role="group" aria-label={t("languageMenu")}>
        <LangButton active={locale === "en"} onDark={onDark} onClick={() => void choose("en")}>EN</LangButton>
        <LangButton active={locale === "hi"} onDark={onDark} onClick={() => void choose("hi")}>हिं</LangButton>
      </div>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("languageMenu")}
        onClick={() => setOpen((current) => !current)}
        className={`grid h-8 w-8 place-items-center rounded-full border ${onDark ? "border-white/25 text-paper" : "border-line bg-panel"}`}
      >
        <Chevron />
      </button>
      {open ? (
        <div id={menuId} role="menu" className={`absolute right-0 top-full z-30 mt-2 w-40 rounded-2xl border border-line p-1 ${menuSurface}`}>
          <LanguageOption active={locale === "en"} onClick={() => void choose("en")}>{t("langEn")}</LanguageOption>
          <LanguageOption active={locale === "hi"} onClick={() => void choose("hi")}>{t("langHi")}</LanguageOption>
        </div>
      ) : null}
    </div>
  );
}

function LangButton({ active, onDark, onClick, children }: { active: boolean; onDark: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 ${active ? "bg-lime text-ink" : onDark ? "text-paper" : "text-mist"}`}
    >
      {children}
    </button>
  );
}

function LanguageOption({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={active} onClick={onClick} className={`block w-full rounded-xl px-3 py-2 text-left text-sm ${active ? "bg-lime text-ink" : "hover:bg-lime/40"}`}>
      {children}
    </button>
  );
}

function AccountMenu({ onDark }: { onDark: boolean }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const menuSurface = useMenuSurface();
  const { session, setSession } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useDismiss(open, () => setOpen(false), ref);
  const user = session?.user;
  const mark = theme === "night" || onDark ? "bg-white/15 text-paper" : "bg-moss text-ink";

  async function logout() {
    setOpen(false);
    await api("/api/auth/logout", { method: "POST" });
    setSession(null);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={`flex max-w-40 items-center gap-2 rounded-full border py-1 pr-2.5 pl-1 text-sm ${onDark ? "border-white/25 text-paper" : "border-line bg-panel"}`}
      >
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-medium ${user ? "bg-lime text-ink" : mark}`}>
          {user ? initial(user.name) : <PersonMark />}
        </span>
        <span className="truncate">{user ? firstName(user.name) : t("account")}</span>
        <Chevron />
      </button>
      {open ? (
        <div id={menuId} role="menu" className={`absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-line p-1 ${menuSurface}`}>
          {user ? (
            <>
              <div className="px-3 py-2">
                <p className="truncate font-medium">{user.name}</p>
                <p className="truncate text-xs text-mist">{user.email}</p>
              </div>
              <button type="button" role="menuitem" onClick={() => void logout()} className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-lime/40">{t("logout")}</button>
            </>
          ) : (
            <>
              <Link role="menuitem" to="/login" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-lime/40">{t("login")}</Link>
              <Link role="menuitem" to="/register" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-lime/40">{t("register")}</Link>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function useMenuSurface() {
  const { theme } = useTheme();
  return theme === "night" ? "bg-panel text-paper" : "bg-panel text-ink";
}

function useDismiss(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) close();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

function Chevron() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PersonMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.5 13.2c.8-2 2.4-3 4.5-3s3.7 1 4.5 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function initial(name: string) {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : "A";
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}
