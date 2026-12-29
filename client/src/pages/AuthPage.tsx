import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { PublicUser } from "@shared/types";
import { ApiError, api } from "../api";
import { useAuth } from "../auth";
import { HeaderCluster } from "../components/HeaderTools";
import { btn, field, Logo } from "../components/ui";
import { Motion } from "../motion/Motion";

const messages: Record<string, string> = {
  email_taken: "auth.emailTaken",
  bad_login: "auth.badLogin",
  invalid_body: "auth.invalid",
  rate_limited: "auth.rateLimited",
};

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const login = mode === "login";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await api<{ user: PublicUser }>(login ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify(login ? { email, password } : { name, email, password }),
      });
      await refresh();
      navigate(login ? returnPath(location.state) : "/quiz", { replace: true });
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "";
      setError(t(messages[code] ?? "auth.failed"));
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="hidden flex-col justify-between overflow-hidden bg-rest p-10 text-white lg:flex">
        <p className="display max-w-xl text-[clamp(4rem,6.6vw,6.5rem)] leading-[0.88]">{t("landing.heroTitle")}</p>
        <div className="-mb-10">
          <div className="-mb-2 h-[min(46vh,26rem)]"><Motion slug="goblet-squat" tone="dark" decorative /></div>
          <div className="mx-auto h-24 max-w-md rounded-t-[26px] bg-[#ff6a2e]" />
        </div>
      </aside>

      <div className="flex flex-col px-5 pt-4 pb-10">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="flex min-h-11 items-center gap-2 text-2xl font-bold"><Logo />{t("brand")}</Link>
          <HeaderCluster />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <h1 className="display text-[2.875rem] sm:text-6xl">{t(login ? "auth.loginTitle" : "auth.registerTitle")}</h1>
          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
            {login ? null : (
              <label className="block font-semibold">
                {t("name")}
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={40} required className={`${field} mt-1.5 font-normal`} />
              </label>
            )}
            <label className="block font-semibold">
              {t("email")}
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={120} required className={`${field} mt-1.5 font-normal`} />
            </label>
            <label className="block font-semibold">
              {t("password")}
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={login ? "current-password" : "new-password"}
                minLength={login ? 1 : 8}
                maxLength={72}
                required
                aria-describedby={login ? undefined : "password-hint"}
                className={`${field} mt-1.5 font-normal`}
              />
              {login ? null : <span id="password-hint" className="mt-1.5 block text-[0.9375rem] font-normal text-muted">{t("auth.passwordHint")}</span>}
            </label>
            {error ? <p role="alert" className="rounded-2xl bg-soft px-4 py-3 font-semibold text-[#0e1a30]">{error}</p> : null}
            <button type="submit" disabled={busy} className={`${btn.work} w-full`}>
              {busy ? t("auth.busy") : t(login ? "login" : "register")}
            </button>
          </form>
          <p className="mt-6 flex flex-wrap items-center gap-x-2">
            <span className="text-muted">{t(login ? "auth.noAccount" : "auth.haveAccount")}</span>
            <Link to={login ? "/register" : "/login"} state={location.state} className={btn.text}>{t(login ? "auth.switchRegister" : "auth.switchLogin")}</Link>
          </p>
        </main>
      </div>
    </div>
  );
}

/** Back to the page that asked for the login. Only paths inside this app count. */
function returnPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/app";
}
