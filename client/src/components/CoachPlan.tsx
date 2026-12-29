import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { canCancel, canSubscribe, COACH_INR } from "@shared/billing";
import type { useBilling } from "../billing";
import { priceTiers } from "../content/coach";
import { useLocale } from "../lib";
import { btn } from "./ui";

const KNOWN_ERRORS = ["load", "billing_closed", "billing_busy", "billing_failed", "already_subscribed", "nothing_to_cancel", "rate_limited", "bad_payment"];
const points = priceTiers.find((tier) => tier.id === "coach")!.points;

/** Buying Coach, or the state of a Coach plan that is already running. */
export function CoachPlan({ billing, locked }: { billing: ReturnType<typeof useBilling>; locked: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { state, busy, error, subscribe, cancel } = billing;
  const [asking, setAsking] = useState(false);
  if (!state || state.mode === "off") return null;

  const price = COACH_INR.toLocaleString("en-IN");
  const date = (seconds: number | null) => (seconds == null ? "" : new Date(seconds * 1000).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" }));
  const { standing } = state;
  const message = error ? <p role="alert" className="font-bold text-[#ffb08a]">{t(`billing.error.${KNOWN_ERRORS.includes(error) ? error : "server"}`)}</p> : null;

  if (canSubscribe(standing)) {
    return (
      <Card>
        <h2 className="display text-4xl sm:text-5xl">{standing === "stopped" ? t("billing.title.stopped") : t("coach.lockedTitle", { count: locked })}</h2>
        <p className="max-w-xl text-lg text-night-muted">{standing === "stopped" ? t("billing.body.stopped") : t("coach.lockedBody")}</p>
        <ul className="max-w-xl list-disc space-y-1.5 pl-5">{points[locale].map((point) => <li key={point}>{point}</li>)}</ul>
        {state.open ? (
          <>
            <button type="button" onClick={subscribe} disabled={busy !== null} className={`${btn.work} w-full sm:w-auto sm:self-start`}>
              {busy === "subscribe" ? t("billing.opening") : t("billing.subscribe", { price })}
            </button>
            {message}
            <p className="max-w-xl">{t("billing.terms", { price })}</p>
            <p className="max-w-xl text-night-muted">{t("billing.pay")}</p>
          </>
        ) : <p className="font-bold">{t("billing.down")}</p>}
        <TestNote on={state.mode === "test"} />
      </Card>
    );
  }

  const cancelBody = standing === "active" ? t("billing.cancelEnd", { date: date(state.nextCharge) }) : t("billing.cancelNow");
  return (
    <Card>
      <h2 className="display text-4xl">{t(`billing.title.${standing}`)}</h2>
      <p role="status" className="max-w-xl text-lg">{t(`billing.body.${standing}`, { price, date: date(standing === "ending" ? state.until : state.nextCharge) })}</p>
      {message}
      {!canCancel(standing) ? null : asking ? (
        <div className="space-y-3">
          <p className="max-w-xl"><strong>{t("billing.cancelAsk")}</strong> {cancelBody}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { void cancel().then(() => setAsking(false)); }} disabled={busy !== null} className="min-h-12 rounded-2xl bg-white px-5 font-bold text-[#0e1a30] disabled:opacity-50">
              {busy === "cancel" ? t("billing.cancelling") : t("billing.cancelYes")}
            </button>
            <button type="button" onClick={() => setAsking(false)} disabled={busy !== null} className="min-h-12 rounded-2xl border-2 border-white px-5 font-bold disabled:opacity-50">{t("billing.cancelNo")}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className="min-h-11 self-start font-semibold underline underline-offset-4">{t("billing.cancel")}</button>
      )}
      <TestNote on={state.mode === "test"} />
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <section className="flex flex-col gap-4 rounded-[34px] bg-[#0e1a30] p-7 text-white">{children}</section>;
}

function TestNote({ on }: { on: boolean }) {
  const { t } = useTranslation();
  return on ? <p className="self-start rounded-2xl border-2 border-dashed border-white/60 px-4 py-2 font-bold">{t("billing.test")}</p> : null;
}
