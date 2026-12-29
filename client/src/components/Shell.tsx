import { useEffect, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth";
import { HeaderCluster } from "./HeaderTools";
import { Logo } from "./ui";

const tabs = [
  { to: "/app", key: "nav.today", icon: "M4 20v-5M12 20V10M20 20V4" },
  { to: "/exercises", key: "nav.moves", icon: "M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12" },
  { to: "/food", key: "nav.food", icon: "M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" },
  { to: "/progress", key: "nav.progress", icon: "M3 17l6-6 4 4 8-9M15 6h6v6" },
] as const;

/** Header on every page. Signed-in people get the four tabs: along the bottom on a phone, in the header on a wide screen. */
export function Frame({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { pathname } = useLocation();
  const member = Boolean(session?.user);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className={`flex min-h-dvh flex-col ${member ? "pb-22 lg:pb-0" : ""}`}>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-8 px-5 pt-4 pb-2">
        <Link to={member ? "/app" : "/"} className="flex min-h-11 items-center gap-2 text-2xl font-bold"><Logo />{t("brand")}</Link>
        {member ? (
          <nav aria-label={t("nav.label")} className="hidden gap-1 lg:flex">
            {tabs.map((tab) => (
              <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `flex min-h-11 items-center rounded-full px-4 font-bold ${isActive ? "bg-solid text-on-solid" : "text-muted hover:text-ink"}`}>{t(tab.key)}</NavLink>
            ))}
          </nav>
        ) : null}
        <div className="ml-auto"><HeaderCluster /></div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-3 pb-10">{children}</main>
      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-sm text-muted">
        <p className="max-w-3xl">{t("disclaimer")}</p>
        <p className="mt-2"><Credit /></p>
      </footer>
      {member ? (
        <nav aria-label={t("nav.label")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 rounded-t-[26px] bg-surface px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgb(14_26_48/0.08)] lg:hidden">
          {tabs.map((tab) => (
            <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `flex min-h-13 flex-col items-center justify-center gap-0.5 text-[0.8125rem] ${isActive ? "font-bold text-accent" : "text-muted"}`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tab.icon} /></svg>
              {t(tab.key)}
            </NavLink>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

export function Shell() {
  return <Frame><Outlet /></Frame>;
}

/** RepDB's free licence asks for this link to stay visible. */
export function Credit() {
  const { t } = useTranslation();
  return <>{t("credit")} <a href="https://repdb.co" rel="nofollow noreferrer" target="_blank" className="underline underline-offset-2">RepDB (repdb.co)</a></>;
}
