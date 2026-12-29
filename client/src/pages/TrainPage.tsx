import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import type { LoggedSet } from "@shared/types";
import { api } from "../api";
import { useAuth } from "../auth";
import { FloorCheck } from "../components/FloorCheck";
import { pick, pickList, todayISO, useLocale } from "../lib";

export function TrainPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const plan = session?.plan ?? null;
  const [params] = useSearchParams();
  const [dayIndex, setDayIndex] = useState(() => {
    const requested = Number(params.get("day"));
    if (plan && Number.isInteger(requested) && requested >= 0 && requested < plan.days.length) return requested;
    if (!plan) return 0;
    const today = new Date().getDay();
    const match = plan.days.findIndex((day) => day.weekday === today);
    return match >= 0 ? match : 0;
  });
  const day = plan?.days[dayIndex];
  const initial = useMemo(() => {
    const sets: Record<string, LoggedSet[]> = {};
    day?.items.forEach((item) => {
      sets[item.slug] = Array.from({ length: item.sets }, () => ({ weightKg: null, reps: 0 }));
    });
    return sets;
  }, [day]);
  const [entries, setEntries] = useState<Record<string, LoggedSet[]>>(initial);
  const [seconds, setSeconds] = useState(0);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const timerRef = useRef<number | null>(null);
  const aligned = useRef(false);

  useEffect(() => {
    if (!plan || aligned.current) return;
    aligned.current = true;
    const requested = Number(params.get("day"));
    if (Number.isInteger(requested) && requested >= 0 && requested < plan.days.length) {
      setDayIndex(requested);
      return;
    }
    const match = plan.days.findIndex((item) => item.weekday === new Date().getDay());
    if (match >= 0) setDayIndex(match);
  }, [plan, params]);

  useEffect(() => {
    setEntries(initial);
  }, [initial]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  if (!plan || !day) {
    return (
      <div>
        <h1 className="font-display text-5xl">{t("train.title")}</h1>
        <p className="mt-3 text-mist">{t("train.empty")}</p>
        <Link to="/quiz" className="mt-5 inline-block rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("dash.start")}</Link>
      </div>
    );
  }

  const active = entries[day.items[0]?.slug] ? entries : initial;

  function update(slug: string, index: number, patch: Partial<LoggedSet>) {
    setSaved(false);
    setEntries((current) => {
      const source = current[slug] ? current : initial;
      const sets = source[slug].map((set, setIndex) => setIndex === index ? { ...set, ...patch } : set);
      return { ...source, [slug]: sets };
    });
  }

  function toggleCheck(slug: string, index: number, count: number) {
    setChecks((current) => {
      const next = current[slug] ? [...current[slug]] : Array.from({ length: count }, () => false);
      next[index] = !next[index];
      return { ...current, [slug]: next };
    });
  }

  function applyReps(slug: string, reps: number) {
    const count = Math.max(0, Math.min(100, Math.round(reps)));
    setSaved(false);
    setEntries((current) => {
      const source = current[slug] ? current : initial;
      const sets = source[slug].map((set) => ({ ...set }));
      const empty = sets.findIndex((set) => set.reps === 0);
      const index = empty === -1 ? sets.length - 1 : empty;
      sets[index] = { ...sets[index], reps: count };
      return { ...source, [slug]: sets };
    });
  }

  function addSet(slug: string) {
    setEntries((current) => {
      const source = current[slug] ? current : initial;
      return { ...source, [slug]: [...source[slug], { weightKg: null, reps: 0 }] };
    });
  }

  function startTimer(total: number) {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setSeconds(total);
    const started = Date.now();
    timerRef.current = window.setInterval(() => {
      const left = total - Math.floor((Date.now() - started) / 1000);
      if (left <= 0) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setSeconds(0);
        return;
      }
      setSeconds(left);
    }, 250);
  }

  const currentDay = day;

  async function save() {
    const source = entries[currentDay.items[0].slug] ? entries : initial;
    setError(false);
    try {
      await api("/api/workouts", {
        method: "POST",
        body: JSON.stringify({
          performedOn: todayISO(),
          dayLabel: `${currentDay.weekday}:${currentDay.focus}`,
          entries: currentDay.items.map((item) => ({ slug: item.slug, sets: source[item.slug] })),
        }),
      });
      setSaved(true);
    } catch {
      setSaved(false);
      setError(true);
    }
  }

  return (
    <div>
      <h1 className="font-display text-5xl">{t("train.title")}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {plan.days.map((item, index) => (
          <button key={`${item.weekday}-${item.focus}`} type="button" onClick={() => { setDayIndex(index); setSaved(false); }} className={`rounded-full px-3 py-1.5 text-sm ${index === dayIndex ? "bg-lime text-ink" : "border border-line"}`}>
            {t(`weekday.${item.weekday}`)}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 text-sm">
        <span>{t("train.timer")}</span>
        {[60, 90, 150].map((value) => (
          <button key={value} type="button" onClick={() => startTimer(value)} className="rounded-full border border-line px-3 py-1">{value}s</button>
        ))}
        <span className="font-display text-3xl text-lime">{seconds > 0 ? seconds : ""}</span>
      </div>
      <div className="mt-6 space-y-5">
        {day.items.map((item) => {
          const exercise = exerciseBySlug[item.slug];
          const sets = active[item.slug] ?? [];
          return (
            <section key={item.slug} className="rounded-3xl border border-line p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link to={`/exercises/${exercise.slug}`} className="text-xl hover:text-lime">{pick(exercise.name, locale)}</Link>
                <span className="text-sm text-mist">{t("rest")} {item.restSec}s · {item.reps} {t("reps")}</span>
              </div>
              <div className="mt-3 space-y-2">
                {sets.map((set, index) => (
                  <div key={`${item.slug}-${index}`} className="grid grid-cols-[2rem_1fr_1fr] items-center gap-2">
                    <span className="text-mist">{index + 1}</span>
                    <input
                      inputMode="decimal"
                      placeholder={t("train.weight")}
                      value={set.weightKg ?? ""}
                      onChange={(event) => update(item.slug, index, { weightKg: event.target.value === "" ? null : Number(event.target.value) })}
                      className="rounded-xl border border-line bg-ink px-3 py-2 text-paper"
                    />
                    <input
                      inputMode="numeric"
                      placeholder={t("train.reps")}
                      value={set.reps || ""}
                      onChange={(event) => update(item.slug, index, { reps: Number(event.target.value || 0) })}
                      className="rounded-xl border border-line bg-ink px-3 py-2 text-paper"
                    />
                  </div>
                ))}
              </div>
              {exercise.formCheck ? (
                <FloorCheck kind={exercise.formCheck} onApply={(reps) => applyReps(item.slug, reps)} />
              ) : null}
              {exercise.formCheck ? (
                <fieldset className="mt-3 space-y-2 rounded-2xl border border-line px-3 py-3">
                  <legend className="px-1 text-sm text-oxide">{t("train.shape")}</legend>
                  <p className="text-sm text-mist">{t("train.shapeNote")}</p>
                  {pickList(exercise.cues, locale).map((cue, cueIndex) => (
                    <label key={cue} className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={checks[item.slug]?.[cueIndex] ?? false}
                        onChange={() => toggleCheck(item.slug, cueIndex, pickList(exercise.cues, locale).length)}
                      />
                      <span>{cue}</span>
                    </label>
                  ))}
                </fieldset>
              ) : null}
              <button type="button" onClick={() => addSet(item.slug)} className="mt-3 text-sm text-mist">{t("train.add")}</button>
            </section>
          );
        })}
      </div>
      <button type="button" onClick={() => void save()} className="mt-6 rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("train.save")}</button>
      {saved ? <p className="mt-3 text-lime">{t("train.saved")} <Link to="/progress" className="underline">{t("train.seeProgress")}</Link></p> : <p className="mt-3 text-sm text-mist">{t("train.done")}</p>}
      {error ? <p className="mt-2 text-sm text-oxide">{t("train.error")}</p> : null}
    </div>
  );
}
