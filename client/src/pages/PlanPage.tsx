import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import { useAuth } from "../auth";
import { pick, useLocale } from "../lib";

export function PlanPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const plan = session?.plan;

  if (!plan) {
    return (
      <div>
        <h1 className="font-display text-5xl">{t("plan.title")}</h1>
        <p className="mt-3 text-mist">{t("plan.empty")}</p>
        <Link to="/quiz" className="mt-5 inline-block rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("dash.start")}</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-5xl">{t("plan.title")}</h1>
      <p className="mt-2 text-mist">{t(`split.${plan.split}`)} · {plan.body.calories} {t("dash.kcal")}</p>
      <p className="mt-2 max-w-2xl text-sm">{t("plan.order")}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {plan.days.map((day) => (
          <section key={`${day.weekday}-${day.focus}`} className="rounded-3xl border border-line bg-panel p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-3xl">{t(`weekday.${day.weekday}`)}</h2>
              <span className="text-sm text-lime">{t(`focus.${day.focus}`)}</span>
            </div>
            <ol className="mt-3 space-y-3">
              {day.items.map((item, index) => {
                const exercise = exerciseBySlug[item.slug];
                return (
                  <li key={item.slug} className="flex items-start justify-between gap-3">
                    <Link to={`/exercises/${exercise.slug}`} className="hover:text-lime">
                      <span className="mr-2 text-mist">{index + 1}</span>
                      {pick(exercise.name, locale)}
                    </Link>
                    <span className="shrink-0 text-sm text-mist">{item.sets} × {item.reps}</span>
                  </li>
                );
              })}
            </ol>
            {day.skipped.length > 0 ? (
              <p className="mt-3 text-xs text-mist">{t("plan.skipped", { items: day.skipped.join(", ") })}</p>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}
