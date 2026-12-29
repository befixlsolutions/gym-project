import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth";
import { LiftCard } from "../components/track/LiftCard";
import { ReadyMap } from "../components/track/ReadyMap";
import { SessionList } from "../components/track/SessionList";
import { WeightCard } from "../components/track/WeightCard";
import { btn, PageTitle } from "../components/ui";
import { number } from "../lib";
import { useWorkouts } from "../workouts";

export function ProgressPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const workouts = useWorkouts();
  const body = session?.plan?.body;
  const started = (workouts?.length ?? 0) > 0;

  return (
    <div>
      <PageTitle>{workouts && !started ? t("progress.titleNew") : t("progress.title")}</PageTitle>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-2 lg:gap-x-12">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
          {workouts ? <><LiftCard workouts={workouts} /><ReadyMap workouts={workouts} /></> : <p className="text-muted">{t("loading")}</p>}
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
          <WeightCard />
          {workouts ? <SessionList workouts={workouts} /> : null}
          {body ? (
            <details className="group rounded-3xl bg-surface">
              <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-5 font-bold [&::-webkit-details-marker]:hidden">
                {t("progress.numbers")}
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"><path d="M4 7l5 5 5-5" /></svg>
              </summary>
              <div className="px-5 pb-5">
                <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-x-5 gap-y-4">
                  <Fact name={t("quiz.bmi")} value={number(body.bmi)} note={t(`band.${body.band}`)} />
                  <Fact name={t("quiz.calories")} value={number(body.calories)} note="kcal" />
                  <Fact name={t("quiz.protein")} value={`${body.proteinG} g`} />
                </dl>
                <p className="mt-4 text-sm text-muted">{t("progress.bmiNote")}</p>
                <p className="mt-2 text-sm text-muted">{t("progress.calorieNote")}</p>
                {body.youthNote ? <p className="mt-2 text-sm text-muted">{t("quiz.youth")}</p> : null}
              </div>
            </details>
          ) : session ? (
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-muted">{t("dash.emptyBody")}</p>
              <Link to="/quiz" className={`${btn.solid} mt-4`}>{t("dash.start")}</Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Fact({ name, value, note }: { name: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{name}</dt>
      <dd><span className="figure-number block pt-1 text-3xl">{value}</span>{note ? <span className="text-sm text-muted">{note}</span> : null}</dd>
    </div>
  );
}
