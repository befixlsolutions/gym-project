import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import { isHold, volumeKg } from "@shared/progression";
import type { LoggedSet, WorkoutLog } from "@shared/types";
import { number, pick, shortDate, useLocale } from "../../lib";
import { btn } from "../ui";

const PAGE = 6;
const FOCUSES = new Set(["full", "upper", "lower", "push", "pull", "legs"]);

export function SessionList({ workouts }: { workouts: WorkoutLog[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [shown, setShown] = useState(PAGE);

  return (
    <section aria-labelledby="sessions">
      <h2 id="sessions" className="text-lg font-bold">{t("progress.sessions")}</h2>
      {workouts.length === 0 ? (
        <div className="mt-2 rounded-3xl bg-surface p-5">
          <p className="text-muted">{t("progress.noSessions")}</p>
          <Link to="/train" className={`${btn.solid} mt-4`}>{t("progress.firstSession")}</Link>
        </div>
      ) : (
        <ul className="mt-2 grid gap-2">
          {workouts.slice(0, shown).map((workout) => {
            const focus = workout.dayLabel.split(":")[1] ?? "";
            const entries = workout.entries.map((entry) => ({ ...entry, sets: entry.sets.filter((set) => set.reps > 0) })).filter((entry) => entry.sets.length > 0);
            const sets = entries.reduce((sum, entry) => sum + entry.sets.length, 0);
            const volume = volumeKg(entries);
            const facts = [
              t("progress.setCount", { count: sets }),
              volume > 0 ? `${number(volume)} kg` : null,
              workout.durationSec ? t("progress.minutes", { count: Math.max(1, Math.round(workout.durationSec / 60)) }) : null,
            ].filter(Boolean).join(", ");
            return (
              <li key={workout.id}>
                <details className="group rounded-3xl bg-surface">
                  <summary className="flex min-h-18 cursor-pointer list-none items-center gap-4 rounded-3xl px-5 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="w-14 shrink-0 font-bold text-accent">{shortDate(workout.performedOn, locale)}</span>
                    <span className="min-w-0 flex-1"><strong className="block leading-tight">{FOCUSES.has(focus) ? t(`focusDay.${focus}`) : t("progress.session")}</strong><span className="text-[0.9375rem] text-muted">{facts}</span></span>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"><path d="M4 7l5 5 5-5" /></svg>
                  </summary>
                  <dl className="divide-y divide-line px-5 pb-4">
                    {entries.map((entry) => (
                      <div key={entry.slug} className="py-2.5">
                        <dt className="font-bold">{exerciseBySlug[entry.slug] ? pick(exerciseBySlug[entry.slug].name, locale) : entry.slug}</dt>
                        <dd className="text-[0.9375rem] text-muted">{entry.sets.map((set) => setLine(set, isHold(entry.slug), t)).join(", ")}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {workouts.length > shown ? <button type="button" onClick={() => setShown((now) => now + PAGE * 2)} className={`${btn.text} mt-2`}>{t("progress.more")}</button> : null}
    </section>
  );
}

function setLine(set: LoggedSet, hold: boolean, t: (key: string, values?: Record<string, unknown>) => string): string {
  if (!set.weightKg) return t(hold ? "session.holdShort" : "session.repsShort", { count: set.reps });
  return `${number(set.weightKg)} kg × ${hold ? t("session.holdShort", { count: set.reps }) : set.reps}`;
}
