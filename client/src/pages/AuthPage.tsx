import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ApiError, api } from "../api";
import { useAuth } from "../auth";
import type { PublicUser } from "@shared/types";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api<{ user: PublicUser }>(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify(mode === "login" ? { email, password } : { name, email, password }),
      });
      await refresh();
      navigate(mode === "login" ? "/app" : "/quiz");
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "server";
      if (code === "email_taken") setError(t("auth.emailTaken"));
      else if (code === "bad_login") setError(t("auth.badLogin"));
      else setError(t("auth.invalid"));
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Link to="/" className="font-display text-3xl">{t("brand")}</Link>
      <h1 className="mt-8 font-display text-4xl">{mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}</h1>
      <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-3">
        {mode === "register" ? (
          <label className="block text-sm text-mist">
            {t("name")}
            <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" required />
          </label>
        ) : null}
        <label className="block text-sm text-mist">
          {t("email")}
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" required />
        </label>
        <label className="block text-sm text-mist">
          {t("password")}
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" required />
        </label>
        {error ? <p className="text-sm text-oxide">{error}</p> : null}
        <button type="submit" className="w-full rounded-full bg-lime py-3 font-medium text-ink">
          {mode === "login" ? t("login") : t("register")}
        </button>
      </form>
      <p className="mt-6 text-sm text-mist">
        {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <Link to={mode === "login" ? "/register" : "/login"} className="text-oxide underline">
          {mode === "login" ? t("auth.switchRegister") : t("auth.switchLogin")}
        </Link>
      </p>
    </div>
  );
}
