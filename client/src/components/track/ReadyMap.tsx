import { useTranslation } from "react-i18next";
import { MUSCLES, recovery, type RecoveryLevel } from "@shared/recovery";
import type { WorkoutLog } from "@shared/types";
import { BodyMap } from "../../motion/BodyMap";

const LEVELS: RecoveryLevel[] = ["ready", "nearly", "resting"];
const COLOUR: Record<RecoveryLevel, string> = { ready: "var(--color-rest)", nearly: "var(--color-soft)", resting: "var(--color-work)" };

export function ReadyMap({ workouts }: { workouts: WorkoutLog[] }) {
  const { t } = useTranslation();
  const state = recovery(workouts, new Date());
  const named = (level: RecoveryLevel) => {
    const list = MUSCLES.filter((muscle) => state[muscle].level === level);
    if (list.length === 0) return t("progress.noMuscle");
    return list.length === MUSCLES.length ? t("progress.allMuscles") : list.map((muscle) => t(`muscle.${muscle}`)).join(", ");
  };
  const label = LEVELS.map((level) => `${t(`progress.${level}`)}: ${named(level)}`).join(". ");

  return (
    <section aria-labelledby="ready">
      <h2 id="ready" className="text-lg font-bold">{t("progress.readyTitle")}</h2>
      <div className="mt-2 flex items-center gap-3 sm:gap-8">
        <BodyMap className="h-auto w-[54%] max-w-72 shrink-0" colour={(muscle) => COLOUR[state[muscle].level]} label={label} />
        <ul className="grid gap-3 text-[0.9375rem] leading-tight">
          {LEVELS.map((level) => (
            <li key={level} className="flex gap-2">
              <span aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-surface" style={{ background: COLOUR[level] }} />
              <span><strong className="block">{t(`progress.${level}`)}</strong><span className="text-muted">{named(level)}</span></span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-2 text-sm text-muted">{t("progress.readyNote")}</p>
    </section>
  );
}
