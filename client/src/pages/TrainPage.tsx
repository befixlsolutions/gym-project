import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { dayLabel, doneThisWeek, nextDayIndex } from "@shared/climb";
import { exerciseBySlug } from "@shared/exercises";
import { isHold, perHand, repRange, suggest, usesWeight, weightStep, type Suggestion } from "@shared/progression";
import type { LoggedExercise, LoggedSet, PlanDay, WorkoutLog } from "@shared/types";
import { api } from "../api";
import { useAuth } from "../auth";
import { FloorCheck } from "../components/FloorCheck";
import { SessionDone } from "../components/SessionDone";
import { Frame } from "../components/Shell";
import { btn, Empty } from "../components/ui";
import { number, pick, pickList, todayISO, useLocale } from "../lib";
import { Motion } from "../motion/Motion";
import { alertRestOver, readySound, useWakeLock } from "../session";
import { useWorkouts } from "../workouts";

const MAX_SETS = 8;

type Draft = { user: string; date: string; label: string; startedAt: number; logged: Record<string, LoggedSet[]>; current: number };
type Phase = "work" | "rest" | "complete";
type Sheet = "list" | "camera" | null;

export function TrainPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [params] = useSearchParams();
  const workouts = useWorkouts();
  const days = session?.plan?.days;

  if (!session || !days || days.length === 0) {
    return <Frame><Empty title={t("train.title")} body={t("train.empty")} action={<Link to="/quiz" className={btn.work}>{t("dash.start")}</Link>} /></Frame>;
  }
  if (!workouts) return <div className="grid min-h-dvh place-items-center bg-night text-white">{t("loading")}</div>;

  const asked = params.get("day");
  const wanted = asked === null ? NaN : Number(asked);
  const index = Number.isInteger(wanted) && days[wanted] ? wanted : nextDayIndex(days, doneThisWeek(workouts, todayISO()), new Date().getDay());
  return <Session key={index} day={days[index]} userId={session.user.id} workouts={workouts} />;
}

function Session({ day, userId, workouts }: { day: PlanDay; userId: string; workouts: WorkoutLog[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const label = dayLabel(day);
  const [draft, setDraft] = useState<Draft>(() => restore(userId, label) ?? { user: userId, date: todayISO(), label, startedAt: Date.now(), logged: {}, current: 0 });
  const [phase, setPhase] = useState<Phase>("work");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [rest, setRest] = useState({ until: 0, total: 1, note: "" });
  const [saving, setSaving] = useState<"idle" | "busy" | "failed">("idle");
  const [saved, setSaved] = useState<{ entries: LoggedExercise[]; durationSec: number } | null>(null);

  const item = day.items[draft.current] ?? day.items[0];
  const exercise = exerciseBySlug[item.slug];
  const logged = draft.logged[item.slug] ?? [];
  const hint = suggest(item, workouts);
  const [low, high] = repRange(item);
  const hold = isHold(item.slug);
  const step = weightStep(exercise);
  const [load, setLoad] = useState(() => startingLoad(hint, logged));
  const total = Object.values(draft.logged).reduce((sum, sets) => sum + sets.length, 0);

  useWakeLock(!saved);

  useEffect(() => {
    if (!saved) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft, saved]);

  const goTo = useCallback((index: number, from: Draft) => {
    const next = day.items[index];
    setDraft({ ...from, current: index });
    setLoad(startingLoad(suggest(next, workouts), from.logged[next.slug] ?? []));
  }, [day, workouts]);

  function logSet() {
    readySound();
    const set: LoggedSet = { weightKg: load.kg > 0 ? load.kg : null, reps: load.reps };
    const sets = [...logged, set];
    const next: Draft = { ...draft, logged: { ...draft.logged, [item.slug]: sets } };
    const target = sets.length < item.sets ? draft.current : nextOpen(day, next.logged, draft.current);
    if (target === null) {
      setDraft(next);
      setPhase("complete");
      return;
    }
    if (target === draft.current) setDraft(next);
    else goTo(target, next);
    setRest({ until: Date.now() + item.restSec * 1000, total: item.restSec, note: setText(set, hold, t) });
    setPhase("rest");
  }

  function dropSet(slug: string) {
    setDraft((current) => ({ ...current, logged: { ...current.logged, [slug]: (current.logged[slug] ?? []).slice(0, -1) } }));
    if (phase === "complete") setPhase("work");
  }

  async function save() {
    const entries = day.items.map(({ slug }) => ({ slug, sets: draft.logged[slug] ?? [] })).filter((entry) => entry.sets.length > 0);
    if (entries.length === 0) {
      navigate("/app");
      return;
    }
    setSaving("busy");
    const durationSec = Math.min(6 * 60 * 60, Math.round((Date.now() - draft.startedAt) / 1000));
    try {
      await api("/api/workouts", { method: "POST", body: JSON.stringify({ performedOn: draft.date, dayLabel: label, entries, durationSec }) });
      localStorage.removeItem(DRAFT_KEY);
      setSheet(null);
      setSaved({ entries, durationSec });
    } catch {
      setSaving("failed");
    }
  }

  if (saved) return <SessionDone day={day} entries={saved.entries} durationSec={saved.durationSec} history={workouts} />;

  const setNumber = logged.length + 1;
  const upNext = `${t("session.setOf", { set: Math.min(setNumber, MAX_SETS), total: Math.max(item.sets, setNumber) })}${load.kg > 0 ? `, ${number(load.kg)} kg${perHand(exercise) ? ` ${t("session.each")}` : ""}` : ""}`;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-night text-white">
      {phase === "work" ? (
        <div className="mx-auto flex min-h-dvh max-w-5xl flex-col lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:px-8 lg:py-6">
          <div className="px-5 pt-3 lg:col-start-2 lg:px-0">
            <div className="flex items-center gap-3">
              <div className="flex flex-1 gap-1.5" role="img" aria-label={t("session.progress", { move: draft.current + 1, total: day.items.length })}>
                {day.items.map((entry) => (
                  <div key={entry.slug} className="h-2 flex-1 overflow-hidden rounded-full bg-night-control">
                    <div className="h-full bg-work" style={{ width: `${Math.min(100, ((draft.logged[entry.slug]?.length ?? 0) / entry.sets) * 100)}%` }} />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setSheet("list")} className="min-h-11 rounded-full bg-night-raised px-4 font-bold">{t("session.overview")}</button>
            </div>
            <h1 className="display mt-2 text-4xl lg:mt-6 lg:text-6xl">{pick(exercise.name, locale)}</h1>
            <p className="mt-1.5 text-night-muted">
              {setNumber > item.sets ? t("session.extraSet", { set: setNumber }) : t("session.setOf", { set: setNumber, total: item.sets })}, {t(hold ? "session.aimHold" : "session.aim", { low, high })}
            </p>
          </div>

          <div className="relative min-h-56 flex-1 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:min-h-0">
            <div className="absolute inset-0"><Motion slug={item.slug} tone="dark" /></div>
          </div>

          <div className="lg:col-start-2 lg:self-end">
            <p className="mx-auto max-w-md px-6 py-3 text-center text-balance text-[#dce5f2] lg:mx-0 lg:px-0 lg:text-left lg:text-lg">{pickList(exercise.cues, locale)[(setNumber - 1) % exercise.cues[locale].length]}</p>
            <section className="flex flex-col gap-3 rounded-t-[30px] bg-night-raised p-4 pb-[max(1.125rem,env(safe-area-inset-bottom))] lg:rounded-[30px]">
              <Advice hint={hint} slug={item.slug} />
              <div className="grid grid-cols-2 gap-2.5">
                <Stepper
                  value={number(load.kg)}
                  unit={usesWeight(exercise) ? `kg${perHand(exercise) ? ` ${t("session.each")}` : ""}` : t("session.addedKg")}
                  less={t("session.lessWeight")}
                  more={t("session.moreWeight")}
                  onLess={() => setLoad((now) => ({ ...now, kg: Math.max(0, now.kg - step) }))}
                  onMore={() => setLoad((now) => ({ ...now, kg: Math.min(500, now.kg + step) }))}
                />
                <Stepper
                  value={String(load.reps)}
                  unit={hold ? t("session.seconds") : t("reps")}
                  less={t("session.fewerReps")}
                  more={t("session.moreReps")}
                  onLess={() => setLoad((now) => ({ ...now, reps: Math.max(1, now.reps - (hold ? 5 : 1)) }))}
                  onMore={() => setLoad((now) => ({ ...now, reps: Math.min(100, now.reps + (hold ? 5 : 1)) }))}
                />
              </div>
              <button type="button" onClick={logSet} disabled={logged.length >= MAX_SETS} className={`${btn.work} min-h-17 text-[1.4rem]`}>{t("session.log")}</button>
              {exercise.formCheck ? (
                <button type="button" onClick={() => setSheet("camera")} className="min-h-11 font-semibold underline underline-offset-4">{t("session.camera")}</button>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}

      {phase === "rest" ? (
        <Rest
          until={rest.until}
          total={rest.total}
          note={rest.note}
          slug={item.slug}
          name={pick(exercise.name, locale)}
          line={upNext}
          onMore={() => setRest((now) => ({ ...now, until: Math.max(now.until, Date.now()) + 15000, total: Math.max(now.total, Math.ceil((now.until - Date.now()) / 1000) + 15) }))}
          onDone={() => setPhase("work")}
        />
      ) : null}

      {phase === "complete" ? (
        <div className="flex min-h-dvh flex-col justify-end gap-4 bg-work p-5 text-on-work">
          <h1 className="display mx-auto w-full max-w-xl text-7xl">{t("session.allLogged")}</h1>
          <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
            {saving === "failed" ? <p role="alert" className="font-bold">{t("train.error")}</p> : null}
            <button type="button" disabled={saving === "busy"} onClick={() => void save()} className="min-h-17 rounded-[22px] bg-[#0e1a30] text-xl font-bold text-white disabled:opacity-60">{t("session.saveSession")}</button>
            <button type="button" onClick={() => setSheet("list")} className="min-h-13 font-bold underline underline-offset-4">{t("session.checkSets")}</button>
          </div>
        </div>
      ) : null}

      {sheet === "list" ? (
        <Overlay title={t("session.soFar")} onClose={() => setSheet(null)}>
          <ol className="flex-1 space-y-2 overflow-y-auto">
            {day.items.map((entry, index) => {
              const sets = draft.logged[entry.slug] ?? [];
              const active = index === draft.current;
              return (
                <li key={entry.slug} className={`flex items-center gap-2 rounded-3xl p-2 ${active ? "bg-night-control" : "bg-night-raised"}`}>
                  <button type="button" onClick={() => { goTo(index, draft); setPhase("work"); setSheet(null); }} className="flex min-h-14 flex-1 items-center gap-3 text-left">
                    <span className="h-14 w-14 shrink-0 rounded-2xl bg-night p-1"><Motion slug={entry.slug} tone="dark" still={0.8} decorative /></span>
                    <span>
                      <strong className="block leading-tight">{pick(exerciseBySlug[entry.slug].name, locale)}</strong>
                      <span className="text-sm text-night-muted">{sets.length > 0 ? sets.map((set) => setText(set, isHold(entry.slug), t)).join(", ") : t("session.setsLeft", { count: entry.sets })}</span>
                    </span>
                  </button>
                  {sets.length > 0 ? (
                    <button type="button" onClick={() => dropSet(entry.slug)} className="min-h-11 shrink-0 rounded-2xl bg-night px-3 text-sm font-bold">{t("session.undo")}</button>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-col gap-2 pt-4">
            {saving === "failed" ? <p role="alert" className="font-bold text-soft">{t("train.error")}</p> : null}
            <button type="button" disabled={total === 0 || saving === "busy"} onClick={() => void save()} className={btn.work}>{t("session.finish")}</button>
            <Link to="/app" className="flex min-h-11 items-center justify-center font-semibold underline underline-offset-4">{total > 0 ? t("session.leaveKeep") : t("session.leave")}</Link>
          </div>
        </Overlay>
      ) : null}

      {sheet === "camera" && exercise.formCheck ? (
        <Overlay title={pick(exercise.name, locale)} onClose={() => setSheet(null)}>
          <FloorCheck kind={exercise.formCheck} onApply={(reps) => { setLoad((now) => ({ ...now, reps: Math.max(1, Math.min(100, Math.round(reps))) })); setSheet(null); }} />
        </Overlay>
      ) : null}
    </div>
  );
}

function Advice({ hint, slug }: { hint: Suggestion; slug: string }) {
  const { t } = useTranslation();
  const exercise = exerciseBySlug[slug];
  const kg = number(hint.weightKg);
  const unit = isHold(slug) ? "Hold" : hint.weightKg > 0 ? "Kg" : "Reps";
  const lead = hint.reason === "first" ? t(usesWeight(exercise) ? "session.firstWeight" : "session.first") : t(`session.${hint.reason}${unit}`, { kg, reps: hint.reps });
  const last = hint.last.length > 0 ? t("session.last", { sets: hint.last.map((set) => setText(set, isHold(slug), t)).join(", ") }) : "";
  return <p className="px-1.5 text-[0.9375rem] text-night-muted"><strong className="text-white">{lead}</strong> {last}</p>;
}

function Stepper({ value, unit, less, more, onLess, onMore }: { value: string; unit: string; less: string; more: string; onLess: () => void; onMore: () => void }) {
  const button = "h-16 w-11 rounded-2xl bg-night-control text-2xl font-semibold active:bg-[#3a4d72]";
  return (
    <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center rounded-[22px] bg-night p-2">
      <button type="button" onClick={onLess} aria-label={less} className={button}>−</button>
      <output className="text-center" aria-live="polite"><span className="figure-number block text-[2.6rem]">{value}</span><span className="text-sm text-night-muted">{unit}</span></output>
      <button type="button" onClick={onMore} aria-label={more} className={button}>+</button>
    </div>
  );
}

function Rest({ until, total, note, slug, name, line, onMore, onDone }: { until: number; total: number; note: string; slug: string; name: string; line: string; onMore: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const tick = () => {
      const now = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(now);
      if (now > 0) return;
      window.clearInterval(timer);
      alertRestOver();
      done.current();
    };
    const timer = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(timer);
  }, [until]);

  return (
    <div className="relative min-h-dvh">
      <div className="absolute inset-x-0 bottom-0 bg-rest transition-[height] duration-1000 ease-linear motion-reduce:transition-none" style={{ height: `${Math.min(100, (left / total) * 100)}%` }} />
      <div className="relative mx-auto flex min-h-dvh max-w-xl flex-col p-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <h1 className="text-[1.375rem] font-bold">{t("rest")}</h1>
        <p className="text-lg text-[#e3ebff]">{t("session.logged", { set: note })}</p>
        <div role="timer" className="figure-number my-auto text-center text-[clamp(9rem,56vw,17rem)] tracking-tight">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</div>
        <div className="mb-5 flex items-center gap-3.5">
          <div className="h-26 w-26 shrink-0 rounded-[26px] bg-night p-1.5"><Motion slug={slug} tone="dark" decorative /></div>
          <div>
            <p className="text-[#e3ebff]">{t("session.upNext")}</p>
            <p className="display text-2xl">{name}</p>
            <p className="mt-1">{line}</p>
          </div>
        </div>
        <div className="grid grid-cols-[7rem_1fr] gap-2.5">
          <button type="button" onClick={onMore} className="min-h-17 rounded-[22px] border-2 border-white text-xl font-bold">{t("session.more15")}</button>
          <button type="button" onClick={onDone} className="min-h-17 rounded-[22px] bg-white text-[1.4rem] font-bold text-[#0e1a30]">{t("session.startNext")}</button>
        </div>
      </div>
    </div>
  );
}

function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-label={title} className="m-0 h-dvh max-h-none w-full max-w-none bg-night p-0 text-white">
      <div className="mx-auto flex h-full max-w-xl flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="display text-3xl">{title}</h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full bg-night-raised px-4 font-bold">{t("session.back")}</button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </dialog>
  );
}

const DRAFT_KEY = "aaroh_session";

/** A session interrupted by a reload or a call picks up where it stopped, on the same day only. */
function restore(user: string, label: string): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    return draft && draft.user === user && draft.label === label && draft.date === todayISO() && draft.logged ? draft : null;
  } catch {
    return null;
  }
}

function startingLoad(hint: Suggestion, logged: LoggedSet[]): { kg: number; reps: number } {
  const previous = logged[logged.length - 1];
  return previous ? { kg: previous.weightKg ?? 0, reps: previous.reps } : { kg: hint.weightKg, reps: hint.reps };
}

function nextOpen(day: PlanDay, logged: Record<string, LoggedSet[]>, from: number): number | null {
  for (let offset = 1; offset <= day.items.length; offset += 1) {
    const index = (from + offset) % day.items.length;
    if ((logged[day.items[index].slug]?.length ?? 0) < day.items[index].sets) return index;
  }
  return null;
}

function setText(set: LoggedSet, hold: boolean, t: (key: string, values?: Record<string, unknown>) => string): string {
  const count = hold ? t("session.holdShort", { count: set.reps }) : String(set.reps);
  return set.weightKg ? `${number(set.weightKg)} kg × ${count}` : hold ? count : t("session.repsShort", { count: set.reps });
}
