import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import { useAuth } from "../auth";
import { setLanguage } from "../i18n";
import { useLocale } from "../lib";
import { themes, useTheme } from "../theme";

export function HeaderCluster({ onBlue = false }: { onBlue?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <LanguageSwitch onBlue={onBlue} />
      <AccountMenu onBlue={onBlue} />
    </div>
  );
}

/** One button that names the other language, in that language. */
function LanguageSwitch({ onBlue }: { onBlue: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const next = locale === "hi" ? "en" : "hi";

  async function change() {
    await setLanguage(next);
    if (session?.profile) {
      await api("/api/profile/locale", { method: "PATCH", body: JSON.stringify({ locale: next }) }).catch(() => undefined);
    }
  }

  return (
    <button type="button" lang={next} onClick={() => void change()} className={`min-h-11 rounded-full px-4 font-bold ${onBlue ? "bg-rest-deep text-white" : "bg-surface text-ink"}`}>
      {t("language")}
    </button>
  );
}

function AccountMenu({ onBlue }: { onBlue: boolean }) {
  const { t } = useTranslation();
  const { session, setSession } = useAuth();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useDismiss(open, () => setOpen(false), ref);
  const user = session?.user;
  const item = "flex min-h-11 w-full items-center rounded-xl px-3 text-left font-semibold hover:bg-ground";

  async function logout() {
    setOpen(false);
    await api("/api/auth/logout", { method: "POST" });
    setSession(null);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={user ? t("accountOf", { name: user.name }) : t("account")}
        onClick={() => setOpen((current) => !current)}
        className={`grid h-11 w-11 place-items-center rounded-full font-bold ${onBlue ? "bg-white text-[#0e1a30]" : "bg-solid text-on-solid"}`}
      >
        {user ? initial(user.name) : <PersonMark />}
      </button>
      {open ? (
        <div id={menuId} className="absolute top-full right-0 z-40 mt-2 w-64 rounded-3xl border border-line bg-surface p-2 text-ink shadow-xl">
          {user ? (
            <div className="px-3 pt-2 pb-3">
              <p className="truncate text-lg font-bold">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          ) : null}
          <div className="mb-1 grid grid-cols-2 gap-1 rounded-2xl bg-ground p-1" role="group" aria-label={t("theme.label")}>
            {themes.map((option) => (
              <button key={option} type="button" aria-pressed={theme === option} onClick={() => setTheme(option)} className={`min-h-11 rounded-xl font-bold ${theme === option ? "bg-solid text-on-solid" : ""}`}>
                {t(`theme.${option}`)}
              </button>
            ))}
          </div>
          {user ? (
            <>
              <Link to="/plan" onClick={() => setOpen(false)} className={item}>{t("nav.plan")}</Link>
              <Link to="/coach" onClick={() => setOpen(false)} className={item}>{t("nav.coach")}</Link>
              <Link to="/quiz" onClick={() => setOpen(false)} className={item}>{t("dash.retake")}</Link>
              <button type="button" onClick={() => void logout()} className={item}>{t("logout")}</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className={item}>{t("login")}</Link>
              <Link to="/register" onClick={() => setOpen(false)} className={item}>{t("register")}</Link>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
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

function PersonMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c1-3.6 3.6-5.4 7-5.4s6 1.8 7 5.4" />
    </svg>
  );
}

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "A";
}
