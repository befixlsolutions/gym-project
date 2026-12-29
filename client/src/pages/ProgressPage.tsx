import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import type { WeightLog, WorkoutLog } from "@shared/types";
import { api } from "../api";
import { useAuth } from "../auth";
import { pick, todayISO, useLocale } from "../lib";

export function ProgressPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session, refresh } = useAuth();
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [weight, setWeight] = useState(session?.profile?.weightKg ? String(session.profile.weightKg) : "");

  useEffect(() => {
    void api<{ weights: WeightLog[] }>("/api/weights").then((data) => setWeights(data.weights));
    void api<{ workouts: WorkoutLog[] }>("/api/workouts").then((data) => setWorkouts(data.workouts));
  }, []);

  async function saveWeight(event: FormEvent) {
    event.preventDefault();
    await api("/api/weights", {
      method: "POST",
      body: JSON.stringify({ weightKg: Number(weight), loggedOn: todayISO() }),
    });
    const data = await api<{ weights: WeightLog[] }>("/api/weights");
    setWeights(data.weights);
    await refresh();
  }

  const body = session?.plan?.body;

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <section>
        <h1 className="font-display text-5xl">{t("progress.title")}</h1>
        {body ? (
          <div className="mt-4 rounded-3xl bg-paper p-5 text-ink">
            <p className="font-display text-6xl">{body.bmi}</p>
            <p>{t(`band.${body.band}`)}</p>
            <p className="mt-3 text-sm">{t("progress.bmiNote")}</p>
            {body.youthNote ? <p className="mt-2 text-sm">{t("quiz.youth")}</p> : null}
          </div>
        ) : null}
        <form onSubmit={(event) => void saveWeight(event)} className="mt-4 flex gap-2">
          <input value={weight} onChange={(event) => setWeight(event.target.value)} inputMode="decimal" className="w-32 rounded-xl border border-line bg-ink px-3 py-3 text-paper" />
          <button type="submit" className="rounded-full bg-lime px-4 font-medium text-ink">{t("progress.weight")}</button>
        </form>
        <p className="mt-3 text-sm text-mist">{t("progress.calorieNote")}</p>
      </section>
      <section>
        <h2 className="font-display text-3xl">{t("progress.chart")}</h2>
        <WeightChart weights={weights} />
        <h2 className="mt-8 font-display text-3xl">{t("progress.sessions")}</h2>
        <p className="mt-2 text-sm text-mist">{t("progress.lead")}</p>
        {session?.plan ? (
          <div className="mt-4 space-y-3">
            {session.plan.days.map((day, index) => {
              const log = workouts.find((workout) => workout.dayLabel === `${day.weekday}:${day.focus}`);
              return (
                <article key={`${day.weekday}-${day.focus}`} className="rounded-3xl border border-line bg-panel p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl">{t(`weekday.${day.weekday}`)}</h3>
                    <span className="text-sm text-lime">{t(`focus.${day.focus}`)}</span>
                  </div>
                  <p className="mt-1 text-sm text-mist">{log ? t("progress.loggedOn", { date: log.performedOn }) : t("progress.notLogged")}</p>
                  <ol className="mt-3 space-y-2 text-sm">
                    {day.items.map((item, itemIndex) => {
                      const exercise = exerciseBySlug[item.slug];
                      const logged = log?.entries.find((entry) => entry.slug === item.slug);
                      const done = logged?.sets.filter((set) => set.reps > 0) ?? [];
                      return (
                        <li key={item.slug} className="flex flex-wrap justify-between gap-2">
                          <span><span className="mr-2 text-oxide">{itemIndex + 1}</span>{pick(exercise.name, locale)}</span>
                          <span className="text-mist">
                            {done.length > 0
                              ? done.map((set) => `${set.weightKg ?? "—"} kg × ${set.reps}`).join(", ")
                              : log
                                ? t("progress.emptySets")
                                : `${item.sets} × ${item.reps}`}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                  <Link to={`/train?day=${index}`} className="mt-4 inline-block rounded-full bg-lime px-4 py-2 text-sm font-medium text-ink">{t("progress.open")}</Link>
                </article>
              );
            })}
          </div>
        ) : <p className="mt-3 text-mist">{t("progress.none")}</p>}
      </section>
    </div>
  );
}

function WeightChart({ weights }: { weights: WeightLog[] }) {
  if (weights.length === 0) return null;
  const values = weights.map((item) => item.weightKg);
  const min = Math.min(...values) - 1;
  const max = Math.max(...values) + 1;
  const width = 520;
  const height = 160;
  const points = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * (width - 16) + 8;
    const y = height - 12 - ((value - min) / (max - min)) * (height - 24);
    return `${x},${y}`;
  }).join(" ");
  const dots = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * (width - 16) + 8;
    const y = height - 12 - ((value - min) / (max - min)) * (height - 24);
    return { x, y, value };
  });
  return (
    <div className="mt-4 rounded-3xl border border-line bg-panel p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
        <polyline fill="none" stroke="#c2410c" strokeWidth="3" points={points} />
        {dots.map((dot) => <circle key={`${dot.x}-${dot.value}`} cx={dot.x} cy={dot.y} r="4" fill="#c2410c" />)}
      </svg>
      <p className="mt-2 text-sm text-mist">{weights[0].loggedOn} · {weights[0].weightKg} kg → {weights[weights.length - 1].loggedOn} · {weights[weights.length - 1].weightKg} kg</p>
    </div>
  );
}
