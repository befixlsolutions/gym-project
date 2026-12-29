import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { CoachNotes } from "@shared/coach";
import { api } from "../api";
import { useAuth } from "../auth";
import { useBilling } from "../billing";
import { CoachPlan } from "../components/CoachPlan";
import { PriceCards } from "../components/PriceCards";
import { btn, Empty, PageTitle } from "../components/ui";
import { useLocale } from "../lib";

const PARTS = ["open", "work", "close"] as const;

export function CoachPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const billing = useBilling();
  const [notes, setNotes] = useState<CoachNotes | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const ready = Boolean(session?.plan && session.profile);

  useEffect(() => {
    if (!ready) return;
    let gone = false;
    setFailed(false);
    api<CoachNotes>(`/api/coach?locale=${locale}`)
      .then((next) => { if (!gone) setNotes(next); })
      .catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [ready, locale, billing.changed, tries]);

  if (!ready) return <Empty title={t("nav.coach")} body={t("coach.empty")} action={<Link to="/quiz" className={btn.work}>{t("dash.start")}</Link>} />;
  if (failed) return <Empty title={t("coach.title")} body={t("coach.error")} action={<button type="button" onClick={() => setTries(tries + 1)} className={btn.work}>{t("coach.retry")}</button>} />;
  if (!notes) return <p className="text-muted">{t("loading")}</p>;

  return (
    <div>
      <PageTitle note={notes.week}>{t("coach.title")}</PageTitle>
      <p className="mt-2 max-w-2xl text-muted">{notes.food}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {notes.days.map((day, index) => (
          <article key={`${day.weekday}-${day.focus}`} className="flex flex-col rounded-[30px] bg-surface p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-3xl">{t(`weekday.${day.weekday}`)}</h2>
              <span className="font-bold text-accent">{t(`focus.${day.focus}`)}</span>
            </div>
            <dl className="mt-4 flex-1 space-y-3">
              {PARTS.map((part) => <Part key={part} name={t(`coach.${part}`)}>{day[part]}</Part>)}
              <Part name={t("coach.watch")}>
                {day.skipped.length > 0 ? t("coach.watchSkipped", { moves: day.skipped.map((pattern) => t(`pattern.${pattern}`)).join(", ") }) : t("coach.watchNone")}
              </Part>
            </dl>
            <Link to={`/train?day=${index}`} className={`${btn.text} mt-3 self-start`}>{t("plan.start", { day: t(`weekday.${day.weekday}`) })}</Link>
          </article>
        ))}
        {notes.locked > 0 ? <CoachPlan billing={billing} locked={notes.locked} /> : null}
      </div>
      {notes.locked === 0 ? <div className="mt-14"><CoachPlan billing={billing} locked={0} /></div> : null}
      {billing.state?.mode === "off" ? (
        <section className="mt-14">
          <h2 className="display text-4xl">{t("coach.cost")}</h2>
          <p className="mt-3 max-w-2xl text-muted">{t("billing.off")}</p>
          <div className="mt-6"><PriceCards locale={locale} loggedIn show={["desk", "coach", "floor"]} here="coach" /></div>
        </section>
      ) : null}
    </div>
  );
}

function Part({ name, children }: { name: string; children: string }) {
  return (
    <div>
      <dt className="font-bold">{name}</dt>
      <dd className="text-muted">{children}</dd>
    </div>
  );
}
