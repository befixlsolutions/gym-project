import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import { useAuth } from "../auth";
import { btn, Empty, PageTitle } from "../components/ui";
import { pick, useDose, useLocale } from "../lib";
import { Motion } from "../motion/Motion";

export function PlanPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const dose = useDose();
  const { session } = useAuth();
  const plan = session?.plan;

  if (!plan) return <Empty title={t("plan.title")} body={t("plan.empty")} action={<Link to="/quiz" className={btn.work}>{t("dash.start")}</Link>} />;

  return (
    <div>
      <PageTitle note={t("plan.note", { split: t(`split.${plan.split}`) })}>{t("plan.title")}</PageTitle>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {plan.days.map((day, index) => (
          <section key={`${day.weekday}-${day.focus}`} className="flex flex-col rounded-[30px] bg-surface p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-3xl">{t(`weekday.${day.weekday}`)}</h2>
              <span className="font-bold text-accent">{t(`focus.${day.focus}`)}</span>
            </div>
            <ol className="mt-2 flex-1 divide-y divide-line">
              {day.items.map((item) => (
                <li key={item.slug}>
                  <Link to={`/exercises/${item.slug}`} className="flex min-h-16 items-center gap-3.5 py-1.5">
                    <span className="h-13 w-13 shrink-0 rounded-2xl bg-stage p-1"><Motion slug={item.slug} still={0.8} decorative /></span>
                    <span className="min-w-0">
                      <strong className="block leading-tight">{pick(exerciseBySlug[item.slug].name, locale)}</strong>
                      <span className="text-[0.9375rem] text-muted">{dose(item)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            {day.skipped.length > 0 ? <p className="mt-3 text-[0.9375rem] text-muted">{t("plan.skipped", { items: day.skipped.map((item) => t(`pattern.${item}`)).join(", ") })}</p> : null}
            <Link to={`/train?day=${index}`} className={`${btn.work} mt-4`}>{t("plan.start", { day: t(`weekday.${day.weekday}`) })}</Link>
          </section>
        ))}
      </div>
      <Link to="/quiz" className={`${btn.text} mt-6`}>{t("dash.retake")}</Link>
    </div>
  );
}
