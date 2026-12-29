import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { weeklyTop } from "@shared/climb";
import { exerciseBySlug } from "@shared/exercises";
import { isHold } from "@shared/progression";
import type { WorkoutLog } from "@shared/types";
import { number, pick, todayISO, useLocale } from "../../lib";

type Lift = { slug: string; steps: (number | null)[]; unit: "kg" | "reps" };

/** The moves trained in the most weeks lately, up to three. */
function topLifts(workouts: WorkoutLog[], today: string): Lift[] {
  const sessions = new Map<string, number>();
  for (const workout of workouts) {
    for (const entry of workout.entries) {
      if (exerciseBySlug[entry.slug] && entry.sets.some((set) => set.reps > 0)) sessions.set(entry.slug, (sessions.get(entry.slug) ?? 0) + 1);
    }
  }
  return [...sessions]
    .map(([slug, count]) => {
      const weeks = weeklyTop(slug, workouts, today);
      return { slug, count, unit: weeks[0].unit, steps: weeks.map((week) => week.value), trained: weeks.filter((week) => week.value !== null).length };
    })
    .filter((lift) => lift.trained > 0)
    .sort((a, b) => b.trained - a.trained || b.count - a.count || Number(b.unit === "kg") - Number(a.unit === "kg"))
    .slice(0, 3);
}

/** Eight weeks of one move as steps. A week without the move stays an open slot. */
export function LiftCard({ workouts }: { workouts: WorkoutLog[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const lifts = useMemo(() => topLifts(workouts, todayISO()), [workouts]);
  const [chosen, setChosen] = useState<string | null>(null);
  const lift = lifts.find((item) => item.slug === chosen) ?? lifts[0];

  if (!lift) {
    return (
      <section className="flex min-h-64 flex-col justify-between gap-6 rounded-[30px] bg-rest p-5 text-white">
        <div className="flex h-28 items-end gap-1" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="flex-1 rounded-lg border-2 border-dashed border-rest-light" style={{ height: `${30 + index * 10}%` }} />)}
        </div>
        <div>
          <h2 className="display text-3xl">{t("progress.liftEmpty")}</h2>
          <p className="mt-1.5 text-[#e3ebff]">{t("progress.liftEmptyBody")}</p>
        </div>
      </section>
    );
  }

  const values = lift.steps.filter((value): value is number => value !== null);
  const now = values[values.length - 1];
  const change = Math.round((now - values[0]) * 10) / 10;
  const top = Math.max(...values, 1);
  const lastIndex = lift.steps.lastIndexOf(now);
  const unit = (value: number) => lift.unit === "kg" ? `${number(value)} kg` : t(isHold(lift.slug) ? "session.holdShort" : "session.repsShort", { count: value });
  const name = pick(exerciseBySlug[lift.slug].name, locale);
  const trend = values.length < 2 ? t("progress.oneWeek") : change === 0 ? t("progress.steady") : t(change > 0 ? "progress.up" : "progress.down", { value: unit(Math.abs(change)) });

  return (
    <section className="rounded-[30px] bg-rest p-4 pb-3.5 text-white" aria-label={t("progress.lifts")}>
      <div className="no-bar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {lifts.map((item) => (
          <button
            key={item.slug}
            type="button"
            aria-pressed={item.slug === lift.slug}
            onClick={() => setChosen(item.slug)}
            className={`min-h-11 shrink-0 grow rounded-full px-4 text-[0.9375rem] font-bold whitespace-nowrap ${item.slug === lift.slug ? "bg-white text-[#0e1a30]" : "bg-rest-deep text-white"}`}
          >
            {pick(exerciseBySlug[item.slug].name, locale)}
          </button>
        ))}
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-2.5 px-1">
        <span className="figure-number text-6xl">{unit(now)}</span>
        <span>{trend}</span>
      </p>
      <div className="mt-3 flex h-36 items-end gap-1" role="img" aria-label={t("progress.liftChart", { name, values: lift.steps.map((value) => (value === null ? t("progress.gap") : unit(value))).join(", ") })}>
        {lift.steps.map((value, index) => value === null
          ? <div key={index} className="h-3 flex-1 rounded-lg border-2 border-dashed border-rest-light" />
          : <div key={`${lift.slug}-${index}`} className="rise flex-1 rounded-lg" style={{ height: `${Math.max(12, (value / top) * 100)}%`, background: index === lastIndex ? "#ff6a2e" : "var(--color-rest-light)", animationDelay: `${index * 40}ms` }} />)}
      </div>
      <div className="flex justify-between px-0.5 pt-1.5 text-sm"><span>{t("progress.eightWeeks")}</span><span>{t("progress.thisWeek")}</span></div>
    </section>
  );
}
