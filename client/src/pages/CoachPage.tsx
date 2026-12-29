import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PriceCards } from "../components/PriceCards";
import { btn, Empty, PageTitle } from "../components/ui";
import { useAuth } from "../auth";
import { coachBrief } from "../content/coach";
import { useLocale } from "../lib";

const PARTS = ["open", "work", "close", "watch"] as const;

export function CoachPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const plan = session?.plan ?? null;
  const profile = session?.profile ?? null;

  if (!plan || !profile) return <Empty title={t("nav.coach")} body={t("coach.empty")} action={<Link to="/quiz" className={btn.work}>{t("dash.start")}</Link>} />;

  const brief = coachBrief(plan, profile, locale, (pattern) => t(`pattern.${pattern}`));
  return (
    <div>
      <PageTitle note={brief.week}>{t("coach.title")}</PageTitle>
      <p className="mt-2 max-w-2xl text-muted">{brief.food}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {brief.days.map((day, index) => (
          <article key={`${day.weekday}-${day.focus}`} className="flex flex-col rounded-[30px] bg-surface p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-3xl">{t(`weekday.${day.weekday}`)}</h2>
              <span className="font-bold text-accent">{t(`focus.${day.focus}`)}</span>
            </div>
            <dl className="mt-4 flex-1 space-y-3">
              {PARTS.map((part) => (
                <div key={part}>
                  <dt className="font-bold">{t(`coach.${part}`)}</dt>
                  <dd className="text-muted">{day[part]}</dd>
                </div>
              ))}
            </dl>
            <Link to={`/train?day=${index}`} className={`${btn.text} mt-3 self-start`}>{t("plan.start", { day: t(`weekday.${day.weekday}`) })}</Link>
          </article>
        ))}
      </div>
      <section className="mt-14">
        <h2 className="display text-4xl">{t("coach.cost")}</h2>
        <p className="mt-3 max-w-2xl text-muted">{t("coach.costNote")}</p>
        <div className="mt-6"><PriceCards locale={locale} loggedIn show={["desk", "coach", "floor"]} here="coach" /></div>
      </section>
    </div>
  );
}
