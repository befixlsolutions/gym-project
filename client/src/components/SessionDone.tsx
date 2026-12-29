import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dayLabel } from "@shared/climb";
import { exerciseBySlug } from "@shared/exercises";
import { isHold, newBests, volumeKg } from "@shared/progression";
import type { LoggedExercise, Muscle, PlanDay, WorkoutLog } from "@shared/types";
import { useAuth } from "../auth";
import { number, pick, useLocale } from "../lib";
import { BodyMap } from "../motion/BodyMap";

/** The screen after a save. It only claims a best or a biggest day when the history proves it. */
export function SessionDone({ day, entries, durationSec, history }: { day: PlanDay; entries: LoggedExercise[]; durationSec: number; history: WorkoutLog[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const [copied, setCopied] = useState(false);
  const focus = t(`focusDay.${day.focus}`);
  const volume = volumeKg(entries);
  const sets = entries.reduce((sum, entry) => sum + entry.sets.length, 0);
  const minutes = Math.max(1, Math.round(durationSec / 60));

  /* The bars compare the same day of the plan, because it holds the same moves. The title has to beat every day with this focus. */
  const { sameDay, sameFocus } = useMemo(() => {
    const kilos = (keep: (workout: WorkoutLog) => boolean) => history.filter(keep).map((workout) => volumeKg(workout.entries)).filter((value) => value > 0);
    return {
      sameDay: kilos((workout) => workout.dayLabel === dayLabel(day)).slice(0, 4).reverse(),
      sameFocus: kilos((workout) => workout.dayLabel.split(":")[1] === day.focus),
    };
  }, [history, day]);
  const climb = volume > 0 ? [...sameDay, volume] : [];
  const biggest = sameFocus.length > 0 && volume > Math.max(...sameFocus);
  const best = useMemo(() => newBests(entries, history)[0], [entries, history]);
  const worked = new Set<Muscle>(entries.map((entry) => exerciseBySlug[entry.slug].muscle));
  const days = session?.plan?.days ?? [];
  const here = days.findIndex((item) => dayLabel(item) === dayLabel(day));
  const next = days.length > 1 && here >= 0 ? days[(here + 1) % days.length] : null;

  const title = biggest ? t(`done.biggest.${day.focus}`) : t("done.title", { focus });
  const bestText = best
    ? `${pick(exerciseBySlug[best.slug].name, locale)}, ${best.weightKg > 0 ? t("done.bestKg", { kg: number(best.weightKg), reps: best.reps }) : t(isHold(best.slug) ? "session.holdShort" : "session.repsShort", { count: best.reps })}`
    : null;
  const work = t("done.work", { sets, minutes });

  async function share() {
    const text = [title, volume > 0 ? t("done.shareVolume", { kg: number(volume) }) : null, work, bestText ? `${t("done.newBest")}: ${bestText}` : null, t("brand")].filter(Boolean).join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      /* The person closed the share sheet. */
    }
  }

  return (
    <div className="min-h-dvh bg-work text-on-work">
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-7 pb-[max(1.125rem,env(safe-area-inset-bottom))]">
        <h1 className="display text-[clamp(3.25rem,17vw,5.5rem)]">{title}</h1>
        {climb.length > 1 ? (
          <figure className="mt-6">
            <div className="flex h-46 items-end gap-1.5" role="img" aria-label={t("done.chart", { values: climb.map(number).join(", ") })}>
              {climb.map((value, index) => (
                <div key={index} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
                  <span className="text-center text-[0.9375rem] font-bold">{number(value)}</span>
                  <div
                    className="rise rounded-xl"
                    style={{ height: `${barHeight(value, climb)}%`, background: index === climb.length - 1 ? "#0e1a30" : "#ff9a75", animationDelay: `${index * 80}ms` }}
                  />
                </div>
              ))}
            </div>
            <figcaption className="mt-2 text-[0.9375rem] font-semibold">{t("done.caption", { count: climb.length, day: t(`weekday.${day.weekday}`) })}</figcaption>
          </figure>
        ) : null}
        <div className="mt-6 flex items-center gap-4">
          <BodyMap
            className="h-42 w-40 shrink-0"
            base="#ff9a75"
            colour={(muscle) => (worked.has(muscle) ? "#0e1a30" : "#ff9a75")}
            label={t("done.map", { muscles: [...worked].map((muscle) => t(`muscle.${muscle}`)).join(", ") })}
          />
          <dl className="grid min-w-0 gap-3">
            {bestText ? <Fact name={t("done.newBest")} value={bestText} /> : null}
            {volume > 0 && climb.length < 2 ? <Fact name={t("done.lifted")} value={`${number(volume)} kg`} /> : null}
            <Fact name={t("done.workLabel")} value={work} />
          </dl>
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-8">
          {next ? <p className="mb-2 text-lg">{t("done.next", { day: t(`weekday.${next.weekday}`), focus: t(`focusDay.${next.focus}`) })}</p> : null}
          <Link to="/app" className="flex min-h-16 items-center justify-center rounded-[22px] bg-[#0e1a30] text-xl font-bold text-white">{t("done.close")}</Link>
          <button type="button" onClick={() => void share()} className="min-h-14 rounded-[20px] border-2 border-[#0e1a30] text-lg font-bold">{copied ? t("done.copied") : t("done.share")}</button>
        </div>
      </main>
    </div>
  );
}

/** Sessions are close in size, so the bars stretch the difference. The numbers above them stay exact. */
function barHeight(value: number, all: number[]): number {
  const low = Math.min(...all);
  const high = Math.max(...all);
  return high === low ? 82 : 32 + ((value - low) / (high - low)) * 50;
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.9375rem]">{name}</dt>
      <dd className="display text-[1.45rem]">{value}</dd>
    </div>
  );
}
