import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { assessBody } from "@shared/body";
import { buildPlan } from "@shared/plan";
import type { EquipmentChoice, Experience, Goal, Limitation, QuizAnswers, Sex } from "@shared/types";
import { api } from "../api";
import { useAuth } from "../auth";
import { btn, field } from "../components/ui";
import { number, useLocale } from "../lib";

const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];
const dayChoices = [2, 3, 4, 5, 6] as const;
const minuteChoices = [30, 45, 60] as const;
const gear: EquipmentChoice[] = ["full_gym", "dumbbells", "bodyweight"];
const levels: Experience[] = ["beginner", "intermediate"];
const limits: Limitation[] = ["knees", "shoulders", "lowerBack", "wrists"];
const sexes: Sex[] = ["female", "male", "unspecified"];

const titles = ["goal", "schedule", "gear", "level", "limits", "body"] as const;
const LAST = titles.length - 1;

/* The same limits the server checks. */
const fields = [
  { key: "age", label: "quiz.age", low: 16, high: 90 },
  { key: "heightCm", label: "quiz.height", low: 120, high: 230 },
  { key: "weightKg", label: "quiz.weight", low: 35, high: 250 },
] as const;

/** Reads "72,5" as well as "72.5". */
const toNumber = (value: string) => (value.trim() === "" ? NaN : Number(value.replace(",", ".")));

export function Quiz() {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const { session, refresh } = useAuth();
  const known = session?.profile ?? null;
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<"idle" | "busy" | "invalid" | "failed">("idle");
  const [goal, setGoal] = useState<Goal>(known?.goal ?? "muscle");
  const [daysPerWeek, setDays] = useState<QuizAnswers["daysPerWeek"]>(known?.daysPerWeek ?? 3);
  const [sessionMinutes, setMinutes] = useState<QuizAnswers["sessionMinutes"]>(known?.sessionMinutes ?? 45);
  const [equipment, setEquipment] = useState<EquipmentChoice>(known?.equipment ?? "dumbbells");
  const [experience, setExperience] = useState<Experience>(known?.experience ?? "beginner");
  const [limitations, setLimitations] = useState<Limitation[]>(known?.limitations ?? []);
  const [sex, setSex] = useState<Sex>(known?.sex ?? "unspecified");
  const [age, setAge] = useState(known ? String(known.age) : "");
  const [heightCm, setHeight] = useState(known ? String(known.heightCm) : "");
  const [weightKg, setWeight] = useState(known ? String(known.weightKg) : "");

  const choices = { goal, daysPerWeek, sessionMinutes, equipment, experience, limitations, sex, locale };
  const body = { age: toNumber(age), heightCm: toNumber(heightCm), weightKg: toNumber(weightKg) };
  const valid = fields.every(({ key, low: from, high: to }) => fits(key, body[key], from, to));
  const showErrors = state === "invalid" && !valid;
  const answers: QuizAnswers | null = valid ? { ...choices, ...body } : null;
  const preview = answers ? assessBody(answers) : null;

  /* The week does not depend on the body numbers, so the steps are real from the first question. */
  const plan = useMemo(
    () => buildPlan({ goal, daysPerWeek, sessionMinutes, equipment, experience, limitations, sex: "unspecified", age: 30, heightCm: 170, weightKg: 70, locale }),
    [goal, daysPerWeek, sessionMinutes, equipment, experience, limitations, locale],
  );
  const opener = plan.days[0]?.items[0];
  const [low, high] = opener?.reps.split("-") ?? [];

  useEffect(() => {
    window.scrollTo(0, 0);
    if (step > 0) heading.current?.focus({ preventScroll: true });
  }, [step]);

  function go(next: number) {
    setState("idle");
    setStep(next);
  }

  function toggleLimit(limit: Limitation) {
    setLimitations((current) => (current.includes(limit) ? current.filter((item) => item !== limit) : [...current, limit]));
  }

  async function save() {
    if (!answers) {
      setState("invalid");
      const bad = fields.find(({ key, low: from, high: to }) => !fits(key, body[key], from, to));
      if (bad) document.getElementById(`quiz-${bad.key}`)?.focus();
      return;
    }
    setState("busy");
    try {
      await api("/api/profile", { method: "PUT", body: JSON.stringify(answers) });
      await refresh();
      navigate("/app");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="min-h-dvh bg-rest text-white">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col lg:grid lg:grid-cols-[1fr_0.95fr] lg:items-stretch lg:gap-10 lg:p-8">
        <div className="flex flex-1 flex-col px-5 pt-4 lg:px-0 lg:pt-2">
          <div className="flex min-h-11 items-center justify-between gap-4">
            <p className="text-[1.0625rem] font-semibold">{t("quiz.question", { step: step + 1, total: titles.length })}</p>
            {step > 0
              ? <button type="button" onClick={() => go(step - 1)} className="min-h-11 rounded-full bg-rest-deep px-4 font-bold">{t("back")}</button>
              : <Link to="/app" className="flex min-h-11 items-center rounded-full bg-rest-deep px-4 font-bold">{t("quiz.close")}</Link>}
          </div>
          <h1 ref={heading} tabIndex={-1} className="display mt-2 text-[clamp(2.5rem,12.5vw,3.25rem)] outline-none lg:mt-8 lg:text-7xl">{t(`quiz.${titles[step]}`)}</h1>
          <div className="mt-auto pt-5">
            <ol className="flex h-[clamp(5.6rem,calc(30dvh-7rem),9.5rem)] items-end gap-1.5 lg:h-64" aria-label={t("quiz.weekLabel")}>
              {plan.days.map((day, index) => (
                <li
                  key={`${day.weekday}-${day.focus}`}
                  className="min-w-0 flex-1 rounded-xl bg-[#ff6a2e] px-2 pt-2 text-sm leading-tight text-on-work transition-[height] duration-300 motion-reduce:transition-none"
                  style={{ height: `${Math.round(52 + (48 * index) / Math.max(1, plan.days.length - 1))}%` }}
                >
                  <strong className="block truncate">{t(`weekdayShort.${day.weekday}`)}</strong>
                  <span className="block truncate text-[0.8125rem]">{t(`focus.${day.focus}`)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-2.5 mb-4 min-h-12 text-[1.0625rem] text-balance">
              {t("quiz.summary", { count: plan.days.length, minutes: sessionMinutes, gear: t(`quiz.gearShort.${equipment}`) })}
              {opener ? ` ${t("quiz.summaryDose", { sets: opener.sets, low, high: high ?? low, rest: opener.restSec })}` : ""}
            </p>
          </div>
        </div>

        <section className="flex flex-col gap-2 rounded-t-[34px] bg-ground px-3.5 pt-4 text-ink lg:rounded-[34px] lg:p-5" aria-label={t(`quiz.${titles[step]}`)}>
          <div className="flex flex-1 flex-col gap-2">
            {step === 0 ? goals.map((item) => <Option key={item} active={goal === item} name={t(`goal.${item}`)} note={t(`goalBody.${item}`)} onClick={() => setGoal(item)} />) : null}

            {step === 1 ? (
              <>
                <Group label={t("quiz.daysLabel")}>
                  <div className="grid grid-cols-5 gap-1.5">
                    {dayChoices.map((day) => <Tile key={day} active={daysPerWeek === day} label={t("quiz.daysOption", { count: day })} onClick={() => setDays(day)}><span className="figure-number text-4xl">{day}</span></Tile>)}
                  </div>
                  <p className="mt-2 text-muted">{t(`quiz.splitNote.${plan.split}`)}</p>
                </Group>
                <Group label={t("quiz.minutes")}>
                  <div className="grid grid-cols-3 gap-1.5">
                    {minuteChoices.map((minute) => <Tile key={minute} active={sessionMinutes === minute} onClick={() => setMinutes(minute)}><span className="text-lg font-bold">{t("quiz.minutesOption", { count: minute })}</span></Tile>)}
                  </div>
                  <p className="mt-2 text-muted">{t("quiz.minutesNote", { count: plan.days[0]?.items.length ?? 0 })}</p>
                </Group>
              </>
            ) : null}

            {step === 2 ? gear.map((item) => <Option key={item} active={equipment === item} name={t(`quiz.gearName.${item}`)} note={t(`quiz.gearNote.${item}`)} onClick={() => setEquipment(item)} />) : null}

            {step === 3 ? levels.map((item) => <Option key={item} active={experience === item} name={t(`experience.${item}`)} note={t(`quiz.levelNote.${item}`)} onClick={() => setExperience(item)} />) : null}

            {step === 4 ? (
              <>
                <Option active={limitations.length === 0} name={t("quiz.noLimit")} note={t("quiz.noLimitNote")} onClick={() => setLimitations([])} />
                {limits.map((item) => <Option key={item} square active={limitations.includes(item)} name={t(`limit.${item}`)} onClick={() => toggleLimit(item)} />)}
                <p className="px-1.5 py-1 text-muted">{t("quiz.limitsHint")}</p>
              </>
            ) : null}

            {step === LAST ? (
              <>
                <Group label={t("quiz.sex")}>
                  <div className="grid grid-cols-3 gap-1.5">
                    {sexes.map((item) => <Tile key={item} active={sex === item} onClick={() => setSex(item)}><span className="px-1 text-center leading-tight font-bold">{t(`sex.${item}`)}</span></Tile>)}
                  </div>
                </Group>
                <div className="grid grid-cols-3 gap-1.5">
                  {fields.map(({ key, label, low: from, high: to }) => (
                    <Measure
                      key={key}
                      id={`quiz-${key}`}
                      label={t(label)}
                      value={{ age, heightCm, weightKg }[key]}
                      onChange={{ age: setAge, heightCm: setHeight, weightKg: setWeight }[key]}
                      whole={key === "age"}
                      bad={showErrors && !fits(key, body[key], from, to)}
                    />
                  ))}
                </div>
                <div id="quiz-result" className={`rounded-[22px] px-4 py-3.5 ${showErrors ? "bg-soft text-[#0e1a30]" : "bg-surface"}`} aria-live="polite">
                  {preview ? (
                    <>
                      <dl className="grid grid-cols-3 gap-2">
                        <Result name={t("quiz.bmi")} value={number(preview.bmi)} />
                        <Result name={t("quiz.caloriesShort")} value={number(preview.calories)} />
                        <Result name={t("quiz.protein")} value={`${preview.proteinG} g`} />
                      </dl>
                      <p className="mt-2.5 text-[0.9375rem] text-muted">{preview.youthNote ? t("quiz.youth") : t("quiz.previewNote", { band: t(`band.${preview.band}`) })}</p>
                    </>
                  ) : <p className={showErrors ? "font-semibold" : "text-muted"}>{t("quiz.invalid")}</p>}
                </div>
              </>
            ) : null}
          </div>

          <div className="sticky bottom-0 -mx-3.5 bg-ground px-3.5 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:px-0 lg:pb-0">
            {state === "failed" ? <p role="alert" className="mb-2 rounded-2xl bg-soft px-4 py-2.5 font-semibold text-[#0e1a30]">{t("quiz.failed")}</p> : null}
            {step < LAST
              ? <button type="button" onClick={() => go(step + 1)} className={`${btn.work} w-full text-xl`}>{t("next")}</button>
              : <button type="button" onClick={() => void save()} disabled={state === "busy"} className={`${btn.work} w-full text-xl`}>{state === "busy" ? t("quiz.saving") : t("quiz.start")}</button>}
          </div>
        </section>
      </div>
    </div>
  );
}

function fits(key: (typeof fields)[number]["key"], value: number, low: number, high: number): boolean {
  return value >= low && value <= high && (key !== "age" || Number.isInteger(value));
}

function Option({ active, name, note, square = false, onClick }: { active: boolean; name: string; note?: string; square?: boolean; onClick: () => void }) {
  const mark = square ? "rounded-lg" : "rounded-full";
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`flex min-h-16 items-center justify-between gap-3 rounded-[22px] border-[3px] bg-surface px-4 py-2 text-left leading-snug ${active ? "border-accent" : "border-transparent"}`}>
      <span><strong className="block text-[1.1875rem]">{name}</strong>{note ? <span className="text-[0.9375rem] text-muted">{note}</span> : null}</span>
      <span aria-hidden="true" className={`grid h-6.5 w-6.5 shrink-0 place-items-center border-2 ${mark} ${active ? "border-accent bg-accent" : "border-muted"}`}>
        {active ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--color-ground)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg> : null}
      </span>
    </button>
  );
}

function Tile({ active, label, onClick, children }: { active: boolean; label?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} aria-label={label} onClick={onClick} className={`grid min-h-15 place-items-center rounded-[18px] ${active ? "bg-solid text-on-solid" : "bg-surface"}`}>
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return <fieldset className="pb-2"><legend className="mb-1.5 px-1 font-bold">{label}</legend>{children}</fieldset>;
}

function Measure({ id, label, value, onChange, whole, bad }: { id: string; label: string; value: string; onChange: (value: string) => void; whole: boolean; bad: boolean }) {
  return (
    <label className="flex flex-col justify-end text-[0.9375rem] font-bold">
      <span className="px-1">{label}</span>
      <input
        id={id}
        inputMode={whole ? "numeric" : "decimal"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        aria-invalid={bad}
        aria-describedby="quiz-result"
        className={`${field} mt-1 scroll-mb-56 px-3 text-xl font-normal ${bad ? "border-work" : ""}`}
      />
    </label>
  );
}

function Result({ name, value }: { name: string; value: string }) {
  return <div><dt className="text-sm text-muted">{name}</dt><dd className="figure-number mt-1 text-[1.75rem]">{value}</dd></div>;
}
