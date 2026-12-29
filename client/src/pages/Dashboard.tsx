import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dayLabel, doneThisWeek, nextDayIndex, weekRun } from "@shared/climb";
import { exerciseBySlug } from "@shared/exercises";
import { suggest } from "@shared/progression";
import { MUSCLES, recovery } from "@shared/recovery";
import type { PlanDay, WorkoutLog } from "@shared/types";
import { useAuth } from "../auth";
import { btn, Empty } from "../components/ui";
import { number, pick, todayISO, useDose, useLocale } from "../lib";
import { Motion } from "../motion/Motion";
import { useWorkouts } from "../workouts";

export function Dashboard() {
  const { t } = useTranslation();
  const locale = useLocale();
  const dose = useDose();
  const { session } = useAuth();
  const workouts = useWorkouts();
  if (!session) return null;
  const { user, plan, profile } = session;
  const name = user.name.trim().split(/\s+/)[0];

  if (!plan || plan.days.length === 0) {
    return <Empty title={t("dash.hello", { name })} body={t("dash.emptyBody")} action={<Link to="/quiz" className={btn.work}>{t("dash.start")}</Link>} />;
  }
  /* The page names today's session, so it waits for the log instead of guessing and then changing. */
  if (!workouts) return <p className="py-6 text-muted">{t("loading")}</p>;

  const weekday = new Date().getDay();
  const done = doneThisWeek(workouts, todayISO());
  const index = nextDayIndex(plan.days, done, weekday);
  const day = plan.days[index];
  const isToday = day.weekday === weekday && !done.has(dayLabel(day));
  const trainedToday = plan.days.some((item) => item.weekday === weekday && done.has(dayLabel(item)));
  const first = day.items[0];
  const move = exerciseBySlug[first.slug];
  const hint = suggest(first, workouts);

  const title = isToday ? t("dash.dayFor", { focus: t(`focusDay.${day.focus}`), name }) : trainedToday ? t("dash.doneToday", { name }) : t("dash.restDay", { name });
  const line = isToday
    ? t("dash.todayLine", { day: t(`weekday.${day.weekday}`), count: day.items.length, minutes: profile?.sessionMinutes ?? 45 })
    : t("dash.nextLine", { day: t(`weekday.${day.weekday}`), focus: t(`focusDay.${day.focus}`) });

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
      <div className="min-w-0">
        <h1 className="display text-[2.875rem] sm:text-6xl">{title}</h1>
        <p className="mt-2 text-muted">{line}</p>

        <section className="relative mt-4 h-[23.25rem] overflow-hidden rounded-[30px] bg-stage sm:h-[27rem]">
          <div className="absolute top-2 right-[-1.25rem] h-[17.5rem] w-[17.5rem] sm:right-6 sm:h-[21rem] sm:w-[21rem]"><Motion slug={first.slug} /></div>
          <div className="absolute top-5 left-5 w-40 sm:left-7 sm:w-52">
            <p className="text-[0.9375rem] text-muted">{t("dash.firstMove")}</p>
            <h2 className="display mt-0.5 text-[1.8rem] sm:text-4xl">{pick(move.name, locale)}</h2>
            <p className="mt-2.5 text-[0.9375rem]">{dose(first)}</p>
            {hint.reason === "up" && hint.weightKg > 0 ? <p className="text-[0.9375rem] font-bold">{t("dash.goUp", { kg: number(hint.weightKg) })}</p> : null}
            <Link to={`/exercises/${move.slug}`} className="mt-1 inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">{t("dash.seeForm")}</Link>
          </div>
          <Link to={`/train?day=${index}`} className={`${btn.work} absolute inset-x-3 bottom-3 text-xl`}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z" fill="currentColor" /></svg>
            {isToday ? t("dash.startSession") : t("dash.startEarly", { day: t(`weekday.${day.weekday}`) })}
          </Link>
        </section>

        <Climb days={plan.days} done={done} weekday={weekday} run={weekRun(workouts, todayISO())} />
      </div>

      <div className="flex min-w-0 flex-col gap-5 lg:pt-16">
        <section aria-labelledby="moves">
          <div className="flex items-center justify-between gap-3">
            <h2 id="moves" className="text-lg font-bold">{t("dash.moves", { day: t(`weekday.${day.weekday}`) })}</h2>
            <Link to="/plan" className={`${btn.text} shrink-0`}>{t("dash.wholeWeek")}</Link>
          </div>
          <ol className="mt-1 divide-y divide-line">
            {day.items.map((item) => (
              <li key={item.slug}>
                <Link to={`/exercises/${item.slug}`} className="flex min-h-18 items-center gap-4 py-2">
                  <span className="h-15 w-15 shrink-0 rounded-2xl bg-stage p-1"><Motion slug={item.slug} still={0.8} decorative /></span>
                  <span className="min-w-0">
                    <strong className="block leading-tight">{pick(exerciseBySlug[item.slug].name, locale)}</strong>
                    <span className="text-[0.9375rem] text-muted">{dose(item)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
        <Ready workouts={workouts} />
        <Link to="/food" className="flex items-center justify-between gap-4 rounded-3xl bg-surface px-5 py-4">
          <span>
            <strong className="block">{t("dash.food")}</strong>
            <span className="text-[0.9375rem] text-muted">{t("dash.foodLine", { kcal: number(plan.body.calories) })}</span>
          </span>
          <span className="figure-number shrink-0 text-4xl">{plan.body.proteinG} g</span>
        </Link>
      </div>
    </div>
  );
}

/** The week as rising steps. Blue is done, orange is today. */
function Climb({ days, done, weekday, run }: { days: PlanDay[]; done: Set<string>; weekday: number; run: number }) {
  const { t } = useTranslation();
  const count = days.filter((day) => done.has(dayLabel(day))).length;
  return (
    <section className="mt-6" aria-labelledby="climb">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="climb" className="text-lg font-bold">{t("dash.climb")}</h2>
        <p className="text-[0.9375rem] text-muted">{t("dash.weekDone", { done: count, total: days.length })}{run > 1 ? `, ${t("dash.run", { count: run })}` : ""}</p>
      </div>
      <ol className="mt-2 flex items-end gap-1.5">
        {days.map((day, step) => {
          const state = done.has(dayLabel(day)) ? "done" : day.weekday === weekday ? "today" : "open";
          const look = { done: "border-rest bg-rest text-white", today: "border-work bg-work text-on-work", open: "border-line" }[state];
          return (
            <li key={dayLabel(day)} className="min-w-0 flex-1">
              <Link to={`/train?day=${step}`} className="block">
                <span className={`block rounded-xl border-2 text-sm font-bold ${days.length > 4 ? "p-1.5" : "px-2.5 py-2"} ${look}`} style={{ height: `${44 + (66 * step) / Math.max(1, days.length - 1)}px` }}>
                  {state === "done" ? <Tick label={t("dash.done")} wide={days.length < 5} /> : state === "today" ? <span className="block truncate">{t("dash.today")}</span> : null}
                </span>
                <span className="mt-1.5 block truncate text-sm font-bold">{t(`weekdayShort.${day.weekday}`)}</span>
                <span className="block truncate text-sm text-muted">{t(`focus.${day.focus}`)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Tick({ label, wide }: { label: string; wide: boolean }) {
  if (wide) return <span className="block truncate">{label}</span>;
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

function Ready({ workouts }: { workouts: WorkoutLog[] }) {
  const { t } = useTranslation();
  const state = recovery(workouts, new Date());
  const resting = MUSCLES.filter((muscle) => state[muscle].level === "resting");
  return (
    <Link to="/progress" className="flex min-h-14 items-center gap-3 rounded-3xl bg-surface px-5 py-3">
      <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${resting.length > 0 ? "bg-work" : "bg-rest-light"}`} />
      <span>{resting.length > 0 ? t("dash.stillResting", { muscles: resting.slice(0, 3).map((muscle) => t(`muscle.${muscle}`)).join(", ") }) : t("dash.allReady")}</span>
    </Link>
  );
}
