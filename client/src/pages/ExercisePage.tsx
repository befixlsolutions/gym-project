import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exerciseBySlug, exercises } from "@shared/exercises";
import type { Exercise, Locale, PlanDay } from "@shared/types";
import { useAuth } from "../auth";
import { btn, Empty } from "../components/ui";
import { bmiNotes, goalDoses, orderLine, sessionDays } from "../content/coaching";
import { pick, pickList, useDose, useLocale } from "../lib";
import { Motion } from "../motion/Motion";

export function ExercisePage() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const exercise = exerciseBySlug[slug];
  if (!exercise) {
    return <Empty title={t("exercise.absentTitle")} body={t("exercise.absent")} action={<Link to="/exercises" className={btn.work}>{t("exercise.all")}</Link>} />;
  }
  return <Guide key={exercise.slug} exercise={exercise} />;
}

function Guide({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const dose = useDose();
  const { session } = useAuth();
  const [slow, setSlow] = useState(false);
  const [joints, setJoints] = useState(false);

  const days = session?.plan?.days ?? [];
  const owned = days.filter((day) => day.items.some((item) => item.slug === exercise.slug));
  const planDay = owned.find((day) => day.weekday === new Date().getDay()) ?? owned[0];
  const dayIndex = planDay ? days.indexOf(planDay) : -1;
  const flagged = session?.profile?.limitations ?? [];
  const swaps = exercises
    .filter((item) => item.muscle === exercise.muscle && item.slug !== exercise.slug && !item.caution.some((joint) => flagged.includes(joint)))
    .slice(0, 3);
  const caution = exercise.caution.map((joint) => t(`limit.${joint}`)).join(", ");

  return (
    <article>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div className="lg:sticky lg:top-4 lg:self-start">
          <section aria-label={t("exercise.demo")} className="relative -mx-2 h-[24rem] overflow-hidden rounded-[34px] bg-stage sm:mx-0 sm:h-[30rem] lg:h-[36rem]">
            <div className="absolute inset-x-4 top-5 bottom-18"><Motion slug={exercise.slug} speed={slow ? 0.35 : 1} joints={joints} /></div>
            <Link to="/exercises" aria-label={t("exercise.back")} className="absolute top-3.5 left-3.5 grid h-12 w-12 place-items-center rounded-full bg-surface in-data-[theme=night]:bg-ground">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>
            </Link>
            <div className="absolute inset-x-3.5 bottom-3.5 flex gap-1.5">
              <Control active={slow} onClick={() => setSlow(true)}>{t("exercise.slow")}</Control>
              <Control active={!slow} onClick={() => setSlow(false)}>{t("exercise.normal")}</Control>
              <span className="flex-1" />
              <Control active={joints} onClick={() => setJoints((now) => !now)}>{t("exercise.joints")}</Control>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <header>
            <h1 className="display text-[2.6rem] sm:text-6xl">{pick(exercise.name, locale)}</h1>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
              <Dot colour="bg-work"><strong>{t(`muscle.${exercise.muscle}`)}</strong></Dot>
              {exercise.secondary.length > 0 ? <Dot colour="bg-soft">{exercise.secondary.map((item) => t(`muscle.${item}`)).join(", ")}</Dot> : null}
            </p>
            <p className="mt-1 text-muted">{[t(`level.${exercise.level}`), ...exercise.equipment.map((gear) => t(`gear.${gear}`))].join(", ")}</p>
          </header>

          {planDay
            ? <PlanSpot day={planDay} index={dayIndex} exercise={exercise} dose={dose} />
            : (
              <section className="rounded-3xl bg-surface p-5">
                <p>{t(days.length > 0 ? "exercise.notInPlan" : "exercise.noPlan")}</p>
                <Link to={session?.user ? "/quiz" : "/register"} className={btn.text}>{t(days.length > 0 ? "dash.retake" : "exercise.buildWeek")}</Link>
              </section>
            )}

          <section>
            <h2 className="text-xl font-bold">{t("exercise.steps")}</h2>
            <p className="mt-2 text-[1.0625rem]"><strong>{t("exercise.setup")}: </strong>{pick(exercise.setup, locale)}</p>
            <ol className="mt-3 space-y-2.5">
              {pickList(exercise.steps, locale).map((step, index) => (
                <li key={step} className="grid grid-cols-[1.75rem_1fr] items-baseline text-[1.0625rem]"><strong className="text-xl text-accent">{index + 1}</strong><span>{step}</span></li>
              ))}
            </ol>
          </section>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card title={t("exercise.cues")}><Lines items={pickList(exercise.cues, locale)} /></Card>
            <Card title={t("exercise.mistakes")}><Lines items={pickList(exercise.mistakes, locale)} /></Card>
          </div>

          {caution ? <p className="text-muted">{t("exercise.caution", { joints: caution })}</p> : null}
          {exercise.formCheck ? (
            <p className="text-muted">
              {t("exercise.floor")} {planDay ? <Link to={`/train?day=${dayIndex}`} className="font-semibold text-accent underline underline-offset-4">{t("exercise.floorOpen")}</Link> : null}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-12">
        <Video exercise={exercise} locale={locale} />
        <section>
          <h2 className="text-xl font-bold">{t("exercise.doses")}</h2>
          <ul className="mt-2 divide-y divide-line">
            {goalDoses(exercise).map((item) => {
              const mine = session?.profile?.goal === item.goal;
              return (
                <li key={item.goal} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                  <span className={mine ? "font-bold" : ""}>{t(`goal.${item.goal}`)}{mine ? <span className="ml-2 rounded-full bg-solid px-2.5 py-0.5 text-sm text-on-solid">{t("exercise.yourGoal")}</span> : null}</span>
                  <span className="text-muted">{dose({ slug: exercise.slug, sets: item.sets, reps: item.reps })}, {t("exercise.rest", { count: item.restSec })}</span>
                </li>
              );
            })}
          </ul>
          <h2 className="mt-7 text-xl font-bold">{t("exercise.when")}</h2>
          <p className="mt-2 text-muted">{t("exercise.whenDays", { days: sessionDays(exercise).map((day) => t(`focus.${day}`)).join(", ") })} {orderLine(exercise, locale)}</p>
        </section>
      </div>

      {swaps.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-bold">{t("exercise.swaps")}</h2>
          <p className="mt-1 text-muted">{t("exercise.swapsNote")}</p>
          <ul className="mt-3 grid gap-2.5 md:grid-cols-3">
            {swaps.map((item) => (
              <li key={item.slug} className="grid">
                <Link to={`/exercises/${item.slug}`} className="flex min-h-20 items-center gap-4 rounded-3xl bg-surface p-2.5">
                  <span className="h-18 w-18 shrink-0 rounded-2xl bg-stage p-1.5"><Motion slug={item.slug} still={0.8} decorative /></span>
                  <span><strong className="block leading-tight">{pick(item.name, locale)}</strong><span className="text-[0.9375rem] text-muted">{item.equipment.map((gear) => t(`gear.${gear}`)).join(", ")}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <details className="mt-10 rounded-3xl bg-surface px-5 py-1">
        <summary className="flex min-h-13 cursor-pointer items-center text-lg font-bold">{t("exercise.bmi")}</summary>
        <p className="text-muted">{t("exercise.bmiNote")}</p>
        <dl className="grid gap-x-10 gap-y-4 py-4 md:grid-cols-2">
          {bmiNotes(exercise, locale).map((note) => <div key={note.band}><dt className="font-bold">{t(`band.${note.band}`)}</dt><dd className="text-muted">{note.body}</dd></div>)}
        </dl>
      </details>
    </article>
  );
}

/** Where this move sits in the person's own week. */
function PlanSpot({ day, index, exercise, dose }: { day: PlanDay; index: number; exercise: Exercise; dose: ReturnType<typeof useDose> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const place = day.items.findIndex((item) => item.slug === exercise.slug);
  const next = day.items[place + 1];
  return (
    <section className="rounded-3xl bg-surface p-5">
      <p className="font-bold">{t("exercise.inPlan", { day: t(`weekday.${day.weekday}`), focus: t(`focus.${day.focus}`), move: place + 1, total: day.items.length })}</p>
      <p className="text-muted">{dose(day.items[place])}, {t("exercise.rest", { count: day.items[place].restSec })}</p>
      <p className="mt-1 text-muted">
        {next ? <>{t("exercise.next")} <Link to={`/exercises/${next.slug}`} className="font-semibold text-accent underline underline-offset-4">{pick(exerciseBySlug[next.slug].name, locale)}</Link></> : t("exercise.lastMove")}
      </p>
      <Link to={`/train?day=${index}`} className={`${btn.work} mt-4 w-full`}>{t("exercise.start", { day: t(`weekday.${day.weekday}`) })}</Link>
    </section>
  );
}

/** Nothing loads from YouTube until the person asks for it. */
function Video({ exercise, locale }: { exercise: Exercise; locale: Locale }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const name = pick(exercise.name, locale);
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.searchQuery)}`;
  return (
    <section>
      <h2 className="text-xl font-bold">{t("exercise.video")}</h2>
      {exercise.youtubeId ? (
        <>
          <div className="mt-3 aspect-video overflow-hidden rounded-3xl bg-night text-white">
            {open ? (
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${exercise.youtubeId}?rel=0&autoplay=1`}
                title={name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button type="button" onClick={() => setOpen(true)} className="flex h-full w-full flex-col items-center justify-center gap-3 p-5">
                <span className="grid h-17 w-17 place-items-center rounded-full bg-work text-on-work"><svg width="26" height="26" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 2l11 7-11 7z" fill="currentColor" /></svg></span>
                <span className="text-lg font-bold">{t("exercise.play")}</span>
              </button>
            )}
          </div>
          {exercise.videoKind === "pattern" ? <p className="mt-2 text-muted">{t("exercise.patternNote")}</p> : null}
        </>
      ) : <p className="mt-2 text-muted">{t("exercise.missing")}</p>}
      <a href={search} target="_blank" rel="noreferrer" className={btn.text}>{t("exercise.watch")}</a>
    </section>
  );
}

function Control({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`min-h-11 rounded-full px-4 font-bold ${active ? "bg-solid text-on-solid" : "bg-surface text-ink in-data-[theme=night]:bg-ground"}`}>{children}</button>;
}

function Dot({ colour, children }: { colour: string; children: ReactNode }) {
  return <span className="flex items-center gap-2"><span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-full ${colour}`} />{children}</span>;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-3xl bg-surface px-5 py-4"><h2 className="text-lg font-bold">{title}</h2>{children}</section>;
}

function Lines({ items }: { items: string[] }) {
  return <ul className="mt-1 space-y-1.5 text-muted">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}
