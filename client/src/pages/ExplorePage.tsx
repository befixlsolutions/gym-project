import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import type { CatalogExercise } from "../catalog";
import { useAuth } from "../auth";
import { useLocale } from "../lib";
import { PublicBar } from "./Library";

export function ExplorePage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const labels = locale === "hi"
    ? { target: "लक्ष्य", gear: "उपकरण", also: "साथ में" }
    : { target: "Target", gear: "Equipment", also: "Also" };
  const [exercise, setExercise] = useState<CatalogExercise | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    setMissing(false);
    setExercise(null);
    api<{ exercise: CatalogExercise }>(`/api/catalog/${id}`)
      .then((data) => {
        if (active) setExercise(data.exercise);
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen">
      <div className="bg-moss">
        <PublicBar />
      </div>
      <article className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[0.9fr_1.1fr]">
        {missing ? <p>{t("exercise.absent")}</p> : null}
        {!exercise && !missing ? <p className="text-mist">{t("landing.loading")}</p> : null}
        {exercise ? (
          <>
            <div>
              <a href={session?.user ? "/studio" : "/#studio"} className="text-sm capitalize text-oxide">{exercise.bodyParts.join(" · ")}</a>
              <h1 className="mt-2 font-display text-5xl capitalize">{exercise.name}</h1>
              <div className="mt-4 rounded-[28px] border border-line bg-white p-4">
                <img src={exercise.gifUrl} alt={exercise.name} className="mx-auto max-h-[420px] w-full object-contain" />
              </div>
              <p className="mt-3 text-sm text-mist">{t("landing.credit")}</p>
            </div>
            <div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Spec label={labels.target} value={exercise.targetMuscles.join(", ")} />
                <Spec label={labels.gear} value={exercise.equipments.join(", ")} />
                <Spec label={labels.also} value={exercise.secondaryMuscles.join(", ") || "—"} />
              </div>
              <h2 className="mt-8 font-display text-3xl">{t("exercise.steps")}</h2>
              <ol className="mt-4 space-y-3">
                {exercise.instructions.map((step, index) => (
                  <li key={step} className="flex gap-3 rounded-2xl bg-panel p-4">
                    <span className="font-display text-2xl text-oxide">{String(index + 1).padStart(2, "0")}</span>
                    <p>{step.replace(/^Step:\d+\s*/, "")}</p>
                  </li>
                ))}
              </ol>
            </div>
          </>
        ) : null}
      </article>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-panel p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-mist">{label}</p>
      <p className="mt-2 capitalize">{value}</p>
    </div>
  );
}
