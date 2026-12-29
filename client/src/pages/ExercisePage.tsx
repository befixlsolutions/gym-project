import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Exercise, PlanDay } from "@shared/types";
import { exerciseBySlug, exercises } from "@shared/exercises";
import { useAuth } from "../auth";
import { loadClientCatalog, type CatalogExercise } from "../catalog";
import { bmiNotes, goalDoses, orderLine, sampleSession, sessionDays } from "../content/coaching";
import { pick, pickList, useLocale } from "../lib";
import { PublicBar } from "./Library";

export function ExercisePage() {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const exercise = exerciseBySlug[slug];
  const [animation, setAnimation] = useState<CatalogExercise | null | "none">(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (!exercise) return;
    let active = true;
    setAnimation(null);
    const wanted = exercise.name.en.toLowerCase();
    loadClientCatalog()
      .then((list) => {
        if (!active) return;
        const exact = list.find((item) => item.name.toLowerCase() === wanted);
        const loose = list.find((item) => wanted.split(" ").filter((word) => word.length > 3).every((word) => item.name.toLowerCase().includes(word)));
        setAnimation(exact ?? loose ?? "none");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [exercise]);

  if (!exercise) {
    return (
      <div>
        <PublicBar />
        <p className="mx-auto max-w-3xl px-4 py-10">{t("exercise.absent")}</p>
      </div>
    );
  }

  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.searchQuery)}`;
  const sameMuscle = exercises.filter((item) => item.muscle === exercise.muscle && item.slug !== exercise.slug).slice(0, 3);
  const doses = goalDoses(exercise);
  const notes = bmiNotes(exercise, locale);
  const ownedDays = session?.plan?.days.filter((day) => day.items.some((item) => item.slug === exercise.slug)) ?? [];
  const planDay = ownedDays.find((day) => day.weekday === new Date().getDay()) ?? ownedDays[0] ?? null;
  const sample = sampleSession(exercise);
  const lined = (params.get("line") ?? "").split(",").map((item) => exerciseBySlug[item]).filter((item): item is Exercise => Boolean(item));
  const sampleSteps = lined.some((item) => item.slug === exercise.slug) ? lined : sample.steps;
  const hi = locale === "hi";

  return (
    <div>
      <PublicBar />
      <article className="mx-auto max-w-6xl px-4 py-8">
        <Link to={`/exercises?muscle=${exercise.muscle}`} className="text-sm text-oxide">{t(`muscle.${exercise.muscle}`)}</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-5xl md:text-6xl">{pick(exercise.name, locale)}</h1>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full border border-line px-3 py-1">{t(`level.${exercise.level}`)}</span>
            {exercise.equipment.map((gear) => <span key={gear} className="rounded-full border border-line px-3 py-1">{t(`gear.${gear}`)}</span>)}
          </div>
        </div>

        <SessionRail exercise={exercise} planDay={planDay} planDays={session?.plan?.days ?? null} sample={sampleSteps} focusLabel={t(`focus.${planDay?.focus ?? sample.focus}`)} locale={locale} />

        {exercise.formCheck ? (
          <p className="mt-4 max-w-2xl text-sm text-mist">
            {t("exercise.floor")}
            {session ? <> <Link to="/train" className="text-oxide underline">{t("exercise.floorOpen")}</Link></> : null}
          </p>
        ) : null}

        <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[28px] border border-line bg-panel p-3">
            <p className="px-2 pb-2 text-xs uppercase tracking-[0.16em] text-mist">{locale === "hi" ? "एनिमेशन" : "Animation"}</p>
            <div className="overflow-hidden rounded-2xl bg-white">
              {animation && animation !== "none" ? (
                <img src={animation.gifUrl} alt={pick(exercise.name, locale)} className="mx-auto h-80 w-full object-contain" />
              ) : animation === "none" ? (
                <ol className="flex h-80 flex-col justify-center gap-4 px-5 text-ink">
                  {pickList(exercise.steps, locale).map((step, index) => (
                    <li key={step} className="flex gap-3 text-sm">
                      <span className="font-display text-2xl text-oxide">{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="flex h-80 items-center justify-center px-6 text-center text-sm text-ink/50">
                  {hi ? "इस मूव का एनिमेशन लोड हो रहा है।" : "Loading the movement animation."}
                </div>
              )}
            </div>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-line bg-ink">
            {exercise.youtubeId ? (
              <iframe
                className="aspect-video w-full"
                src={`https://www.youtube-nocookie.com/embed/${exercise.youtubeId}?rel=0`}
                title={pick(exercise.name, locale)}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex aspect-video flex-col items-start justify-center gap-4 bg-panel p-6 text-ink">
                <p className="max-w-sm">{t("exercise.missing")}</p>
                <a href={search} target="_blank" rel="noreferrer" className="rounded-full bg-lime px-5 py-3 font-medium text-ink">{hi ? "YouTube पर फॉर्म वीडियो खोलो" : "Open a form video on YouTube"}</a>
              </div>
            )}
            <div className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${exercise.youtubeId ? "text-paper" : "bg-panel text-ink"}`}>
              <span>{exercise.youtubeId ? (exercise.videoKind === "pattern" ? t("exercise.patternNote") : t("library.exact")) : (hi ? "इस पेज पर वीडियो एम्बेड नहीं है।" : "No video is embedded on this page.")}</span>
              <a href={search} target="_blank" rel="noreferrer" className="underline">{t("exercise.watch")}</a>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Info title={locale === "hi" ? "किसे करनी है" : "Who it's for"} body={whoLine(exercise, locale, t)} />
          <Info title={locale === "hi" ? "कब करनी है" : "When to do it"} body={`${sessionDays(exercise).map((day) => t(`focus.${day}`)).join(" · ")}. ${orderLine(exercise, locale)}`} />
          <Info title={t("exercise.setup")} body={pick(exercise.setup, locale)} />
        </div>

        <section className="mt-8">
          <h2 className="font-display text-3xl">{locale === "hi" ? "लक्ष्य के हिसाब से डोज़" : "Dose by goal"}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {doses.map((item) => (
              <div key={item.goal} className="rounded-3xl border border-line bg-panel p-4">
                <p className="text-sm text-oxide">{t(`goal.${item.goal}`)}</p>
                <p className="mt-2 font-display text-3xl">{item.sets} × {item.reps}</p>
                <p className="text-sm text-mist">{t("rest")} {item.restSec}s</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="font-display text-3xl">{locale === "hi" ? "BMI के हिसाब से" : "By BMI"}</h2>
          <p className="mt-2 max-w-2xl text-sm text-mist">{locale === "hi" ? "ये लेबल जाँच नहीं हैं। 18 से कम उम्र पर वयस्क लेबल नहीं लगता।" : "These are not a diagnosis. Under 18, the adult labels stay off."}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {notes.map((note) => (
              <article key={note.band} className="rounded-3xl border border-line bg-panel p-5">
                <h3 className="text-lg">{t(`band.${note.band}`)}</h3>
                <p className="mt-2 text-sm text-mist">{note.body}</p>
              </article>
            ))}
          </div>
        </section>

        {sameMuscle.length > 0 ? (
          <section className="mt-8">
            <h2 className="font-display text-3xl">{hi ? "बदलना हो तो ये" : "Swap it, don't follow it"}</h2>
            <p className="mt-2 max-w-2xl text-sm text-mist">{hi ? "ये अगला कदम नहीं हैं। ऊपर की लाइन ही क्रम है। ये सिर्फ़ उसी मांसपेशी के दूसरे मूव हैं, अगर यह वाला छोड़ना हो।" : "These are not the next step. The line at the top is the order. These are other moves for the same muscle, if you need to replace this one."}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {sameMuscle.map((item) => (
                <Link key={item.slug} to={`/exercises/${item.slug}`} className="rounded-3xl border border-line bg-panel px-4 py-3">
                  {pick(item.name, locale)}
                  <span className="mt-1 block text-sm text-mist">{item.equipment.map((gear) => t(`gear.${gear}`)).join(" · ")}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-8 grid gap-6 md:grid-cols-3">
          <List title={t("exercise.steps")} items={pickList(exercise.steps, locale)} />
          <List title={t("exercise.cues")} items={pickList(exercise.cues, locale)} />
          <List title={t("exercise.mistakes")} items={pickList(exercise.mistakes, locale)} />
        </section>
      </article>
    </div>
  );
}

function SessionRail({ exercise, planDay, planDays, sample, focusLabel, locale }: {
  exercise: Exercise;
  planDay: PlanDay | null;
  planDays: PlanDay[] | null;
  sample: Exercise[];
  focusLabel: string;
  locale: "en" | "hi";
}) {
  const { t } = useTranslation();
  const hi = locale === "hi";
  const steps = planDay
    ? planDay.items.map((item) => {
      const move = exerciseBySlug[item.slug];
      return { slug: item.slug, name: pick(move.name, locale), detail: `${item.sets} × ${item.reps}` };
    })
    : sample.map((item) => ({ slug: item.slug, name: pick(item.name, locale), detail: t(`muscle.${item.muscle}`) }));
  const here = Math.max(0, steps.findIndex((step) => step.slug === exercise.slug));
  const lineQuery = planDay ? "" : `?line=${steps.map((step) => step.slug).join(",")}`;
  const next = steps[here + 1];
  const dayIndex = planDay && planDays ? planDays.indexOf(planDay) : -1;
  const following = planDay && planDays && planDays.length > 1 ? planDays[(dayIndex + 1) % planDays.length] : null;
  const followingFirst = following?.items[0] ? exerciseBySlug[following.items[0].slug] : undefined;
  const dayName = planDay ? t(`weekday.${planDay.weekday}`) : "";
  const title = planDay
    ? (hi ? `${dayName} · ${focusLabel} · मूव ${here + 1}/${steps.length}` : `${dayName} · ${focusLabel} · move ${here + 1} of ${steps.length}`)
    : (hi ? `${focusLabel} का नमूना · मूव ${here + 1}/${steps.length}` : `${focusLabel} sample · move ${here + 1} of ${steps.length}`);

  return (
    <section className="mt-6 rounded-[28px] border border-line bg-panel p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-oxide">{planDay ? (hi ? "तुम्हारा प्लान" : "Your plan") : (hi ? "नमूना सेशन" : "Sample session")}</p>
      <h2 className="mt-1 font-display text-3xl">{title}</h2>
      <p className="mt-3 max-w-2xl text-lg">
        {next
          ? (hi ? `इसके बाद ${next.name}। पहले ${steps[here].name} खत्म करो, फिर वही।` : `After this: ${next.name}. Finish ${steps[here].name}, then do that.`)
          : (hi ? `${steps[here].name} आखिरी मूव है। इसके बाद कुछ नहीं। सेशन रुक जाता है।` : `${steps[here].name} is the last move. Nothing comes after it. The session stops.`)}
      </p>
      <p className="mt-2 max-w-2xl text-sm text-mist">
        {planDay
          ? (hi ? "हरी पंक्ति यह पेज है। सूची ऊपर से नीचे है।" : "The green row is this page. The list runs from the top.")
          : (hi ? "यह नमूना क्रम है। क्विज़ तुम्हारा असली हफ़्ता लिखती है।" : "This order is a sample. The quiz writes your real week.")}
      </p>
      <ol className="mt-4 space-y-2">
        {steps.map((step, index) => {
          const current = step.slug === exercise.slug;
          const when = index < here ? (hi ? "पहले" : "Before") : index > here ? (hi ? "इसके बाद" : "After") : (hi ? "यही पेज" : "This page");
          const row = (
            <>
              <span><span className="mr-3 font-display text-2xl">{index + 1}</span>{step.name}</span>
              <span className="shrink-0 text-sm">{current ? when : `${when} · ${step.detail}`}</span>
            </>
          );
          if (current) return <li key={step.slug} className="flex items-center justify-between gap-3 rounded-2xl bg-lime px-4 py-3 text-ink">{row}</li>;
          return (
            <li key={step.slug}>
              <Link to={`/exercises/${step.slug}${lineQuery}`} className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">{row}</Link>
            </li>
          );
        })}
      </ol>
      {next ? (
        <Link to={`/exercises/${next.slug}${lineQuery}`} className="mt-4 inline-flex rounded-full bg-lime px-5 py-3 font-medium text-ink">
          {hi ? `इसके बाद: ${next.name}` : `After this: ${next.name}`}
        </Link>
      ) : following && followingFirst ? (
        <Link to={`/exercises/${followingFirst.slug}`} className="mt-4 inline-flex rounded-full bg-lime px-5 py-3 font-medium text-ink">
          {hi ? `अगला दिन ${t(`weekday.${following.weekday}`)}: ${pick(followingFirst.name, locale)}` : `Next day, ${t(`weekday.${following.weekday}`)}: ${pick(followingFirst.name, locale)}`}
        </Link>
      ) : null}
      <div className="mt-4">
        <Link to={planDay ? "/plan" : "/quiz"} className="text-sm text-oxide underline">
          {planDay ? (hi ? "पूरा हफ़्ता देखो" : "See the whole week") : (hi ? "क्विज़ से अपना हफ़्ता बनवाओ" : "Build your own week with the quiz")}
        </Link>
      </div>
    </section>
  );
}

function whoLine(exercise: Exercise, locale: "en" | "hi", t: (key: string) => string): string {
  const muscles = [t(`muscle.${exercise.muscle}`), ...exercise.secondary.map((item) => t(`muscle.${item}`))].join(", ");
  const gear = exercise.equipment.map((item) => t(`gear.${item}`)).join(", ");
  if (!exercise.caution.length) {
    return locale === "hi"
      ? `${t(`level.${exercise.level}`)}। मुख्य काम ${muscles} पर। कोई जोड़ इसे हटाता नहीं। उपकरण ${gear}।`
      : `${t(`level.${exercise.level}`)}. It works ${muscles}. No joint flag removes it. You need ${gear}.`;
  }
  const skip = exercise.caution.map((item) => t(`limit.${item}`)).join(", ");
  if (locale === "hi") {
    return `${t(`level.${exercise.level}`)}। मुख्य काम ${muscles} पर। ये जोड़ चिह्नित हों तो छोड़ दो: ${skip}। उपकरण ${gear}।`;
  }
  return `${t(`level.${exercise.level}`)}. It works ${muscles}. Leave it out if you flagged ${skip}. You need ${gear}.`;
}

function Info({ title, body }: { title: string; body: string }) {
  return (
    <section className="rounded-3xl border border-line bg-panel p-5">
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-mist">{body}</p>
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-3xl border border-line bg-panel p-5">
      <h2 className="font-display text-2xl">{title}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-mist">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ol>
    </section>
  );
}
