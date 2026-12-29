import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { assessBody } from "@shared/body";
import type { EquipmentChoice, Experience, Goal, Limitation, QuizAnswers, Sex } from "@shared/types";
import { api } from "../api";
import { useAuth } from "../auth";
import { useLocale } from "../lib";
import { Choice } from "../components/Shell";
import { quizNotes } from "../content/studio";

const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];
const days = [2, 3, 4, 5, 6] as const;
const minutes = [30, 45, 60] as const;
const gear: EquipmentChoice[] = ["full_gym", "dumbbells", "bodyweight"];
const levels: Experience[] = ["beginner", "intermediate"];
const limits: Limitation[] = ["knees", "shoulders", "lowerBack", "wrists"];
const sexes: Sex[] = ["female", "male", "unspecified"];

export function Quiz() {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState<Goal>("muscle");
  const [daysPerWeek, setDays] = useState<QuizAnswers["daysPerWeek"]>(3);
  const [sessionMinutes, setMinutes] = useState<QuizAnswers["sessionMinutes"]>(45);
  const [equipment, setEquipment] = useState<EquipmentChoice>("dumbbells");
  const [experience, setExperience] = useState<Experience>("beginner");
  const [limitations, setLimitations] = useState<Limitation[]>([]);
  const [sex, setSex] = useState<Sex>("unspecified");
  const [age, setAge] = useState("28");
  const [heightCm, setHeight] = useState("170");
  const [weightKg, setWeight] = useState("70");

  function toggleLimit(limit: Limitation) {
    setLimitations((current) => current.includes(limit) ? current.filter((item) => item !== limit) : [...current, limit]);
  }

  const answers: QuizAnswers | null = (() => {
    const parsed = {
      goal,
      daysPerWeek,
      sessionMinutes,
      equipment,
      experience,
      limitations,
      sex,
      age: Number(age),
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      locale,
    };
    if (!Number.isFinite(parsed.age) || parsed.age < 16 || parsed.age > 90) return null;
    if (!Number.isFinite(parsed.heightCm) || parsed.heightCm < 120 || parsed.heightCm > 230) return null;
    if (!Number.isFinite(parsed.weightKg) || parsed.weightKg < 35 || parsed.weightKg > 250) return null;
    return parsed;
  })();

  const preview = answers ? assessBody(answers) : null;

  async function save() {
    if (!answers) {
      setError(t("quiz.invalid"));
      return;
    }
    setError("");
    await api("/api/profile", { method: "PUT", body: JSON.stringify(answers) });
    await refresh();
    navigate("/plan");
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-lime">{step + 1} / 4</p>
      <h1 className="mt-2 font-display text-4xl">{t("quiz.title")}</h1>
      <p className="mt-3 max-w-2xl text-mist">{quizNotes[locale][step]}</p>

      {step === 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-lg">{t("quiz.goal")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {goals.map((item) => (
              <Choice key={item} active={goal === item} title={t(`goal.${item}`)} body={t(`goalBody.${item}`)} onClick={() => setGoal(item)} />
            ))}
          </div>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="mt-6 space-y-6">
          <div>
            <h2 className="mb-3 text-lg">{t("quiz.schedule")}</h2>
            <div className="flex flex-wrap gap-2">
              {days.map((day) => (
                <button key={day} type="button" onClick={() => setDays(day)} className={`rounded-full px-4 py-2 ${daysPerWeek === day ? "bg-lime text-ink" : "border border-line"}`}>{day}</button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 text-lg">{t("quiz.minutes")}</h2>
            <div className="flex flex-wrap gap-2">
              {minutes.map((minute) => (
                <button key={minute} type="button" onClick={() => setMinutes(minute)} className={`rounded-full px-4 py-2 ${sessionMinutes === minute ? "bg-lime text-ink" : "border border-line"}`}>{minute}</button>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-6 space-y-6">
          <div>
            <h2 className="mb-3 text-lg">{t("quiz.gear")}</h2>
            <div className="grid gap-3">
              {gear.map((item) => (
                <Choice key={item} active={equipment === item} title={t(`equipment.${item}`)} onClick={() => setEquipment(item)} />
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 text-lg">{t("quiz.level")}</h2>
            <div className="flex gap-2">
              {levels.map((item) => (
                <button key={item} type="button" onClick={() => setExperience(item)} className={`rounded-full px-4 py-2 ${experience === item ? "bg-lime text-ink" : "border border-line"}`}>{t(`experience.${item}`)}</button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-lg">{t("quiz.limits")}</h2>
            <p className="mb-3 text-sm text-mist">{t("quiz.limitsHint")}</p>
            <div className="flex flex-wrap gap-2">
              {limits.map((item) => (
                <button key={item} type="button" onClick={() => toggleLimit(item)} className={`rounded-full px-4 py-2 ${limitations.includes(item) ? "bg-oxide text-paper" : "border border-line"}`}>{t(`limit.${item}`)}</button>
              ))}
            </div>
            {limitations.length === 0 ? <p className="mt-2 text-sm text-mist">{t("quiz.none")}</p> : null}
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="mt-6 grid gap-6 md:grid-cols-[1fr_0.8fr]">
          <div className="space-y-3">
            <h2 className="text-lg">{t("quiz.body")}</h2>
            <div className="flex flex-wrap gap-2">
              {sexes.map((item) => (
                <button key={item} type="button" onClick={() => setSex(item)} className={`rounded-full px-4 py-2 ${sex === item ? "bg-lime text-ink" : "border border-line"}`}>{t(`sex.${item}`)}</button>
              ))}
            </div>
            <label className="block text-sm text-mist">{t("quiz.age")}<input value={age} onChange={(event) => setAge(event.target.value)} inputMode="numeric" className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" /></label>
            <label className="block text-sm text-mist">{t("quiz.height")}<input value={heightCm} onChange={(event) => setHeight(event.target.value)} inputMode="decimal" className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" /></label>
            <label className="block text-sm text-mist">{t("quiz.weight")}<input value={weightKg} onChange={(event) => setWeight(event.target.value)} inputMode="decimal" className="mt-1 w-full rounded-xl border border-line bg-ink px-3 py-3 text-paper" /></label>
          </div>
          <aside className="rounded-3xl bg-paper p-5 text-ink">
            <p className="text-sm uppercase tracking-[0.16em]">{t("quiz.preview")}</p>
            {preview ? (
              <>
                <p className="mt-4 font-display text-5xl">{preview.bmi}</p>
                <p>{t("quiz.bmi")} · {t(`band.${preview.band}`)}</p>
                <p className="mt-4 text-2xl font-medium">{preview.calories} <span className="text-base font-normal">{t("dash.kcal")}</span></p>
                <p>{preview.proteinG} g {t("quiz.protein")}</p>
                {preview.youthNote ? <p className="mt-3 text-sm">{t("quiz.youth")}</p> : null}
              </>
            ) : <p className="mt-4 text-sm">{t("quiz.invalid")}</p>}
          </aside>
        </section>
      ) : null}

      {error ? <p className="mt-4 text-sm text-oxide">{error}</p> : null}
      <div className="mt-8 flex gap-3">
        {step > 0 ? <button type="button" onClick={() => setStep((value) => value - 1)} className="rounded-full border border-line px-5 py-3">{t("back")}</button> : null}
        {step < 3 ? (
          <button type="button" onClick={() => setStep((value) => value + 1)} className="rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("next")}</button>
        ) : (
          <button type="button" onClick={() => void save()} className="rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("quiz.save")}</button>
        )}
      </div>
    </div>
  );
}
