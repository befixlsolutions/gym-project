import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { artMuscles, artUrl, loadArt, type ArtMove } from "../catalog";
import { Credit } from "../components/Shell";
import { btn, Empty } from "../components/ui";

/** A move from the RepDB set. Its own text is in English, the frame around it follows the chosen language. */
export function ExplorePage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const [moves, setMoves] = useState<ArtMove[] | "loading" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setMoves("loading");
    loadArt()
      .then((list) => { if (active) setMoves(list); })
      .catch(() => { if (active) setMoves("failed"); });
    return () => { active = false; };
  }, [attempt]);

  if (moves === "loading") return <p role="status" className="py-10 text-lg text-muted">{t("loading")}</p>;
  if (moves === "failed") {
    return (
      <Empty title={t("exercise.failedTitle")} body={t("exercise.failed")} action={(
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setAttempt((now) => now + 1)} className={btn.work}>{t("exercise.retry")}</button>
          <Link to="/exercises" className={btn.line}>{t("exercise.all")}</Link>
        </div>
      )} />
    );
  }
  const move = moves.find((item) => item.id === id);
  if (!move) return <Empty title={t("exercise.absentTitle")} body={t("exercise.absent")} action={<Link to="/exercises" className={btn.work}>{t("exercise.all")}</Link>} />;

  const main = artMuscles(move.primary);
  const helpers = artMuscles(move.secondary).filter((muscle) => !main.includes(muscle));
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${move.name} form`)}`;
  const level = ["beginner", "intermediate"].includes(move.level) ? t(`level.${move.level}`) : t("exercise.advanced");

  return (
    <article className="grid gap-6 lg:grid-cols-2 lg:gap-12">
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="relative -mx-2 overflow-hidden rounded-[34px] bg-[#d7f0fa] sm:mx-0">
          {/* The art is 512 pixels wide, so it is never stretched past that. */}
          <div className="relative mx-auto aspect-square max-w-[32rem]">
            <img src={artUrl(move.start)} alt={t(move.peak ? "exercise.artBoth" : "exercise.artOne", { name: move.name })} className="absolute inset-0 h-full w-full object-cover" />
            {move.peak ? <img src={artUrl(move.peak)} alt="" className="peak absolute inset-0 h-full w-full object-cover" /> : null}
          </div>
          <Link to="/exercises" aria-label={t("exercise.back")} className="absolute top-3.5 left-3.5 grid h-12 w-12 place-items-center rounded-full bg-surface">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>
          </Link>
        </div>
        <p className="mt-2 text-sm text-muted"><Credit /></p>
      </div>

      <div className="flex flex-col gap-6">
        <header>
          <h1 lang="en" className="display text-[2.6rem] sm:text-6xl">{move.name}</h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
            {main.length > 0 ? <Worked colour="bg-work" strong names={main.map((item) => t(`muscle.${item}`))} /> : null}
            {helpers.length > 0 ? <Worked colour="bg-soft" names={helpers.map((item) => t(`muscle.${item}`))} /> : null}
          </p>
          <p className="mt-1 text-muted">{level}, <span lang="en">{move.gear.charAt(0).toUpperCase() + move.gear.slice(1)}</span></p>
        </header>
        {move.about ? <p lang="en" className="text-[1.0625rem]">{move.about}</p> : null}
        {move.steps.length > 0 ? (
          <section>
            <h2 className="text-xl font-bold">{t("exercise.steps")}</h2>
            <ol lang="en" className="mt-3 space-y-2.5">
              {move.steps.map((step, index) => (
                <li key={`${index}-${step}`} className="grid grid-cols-[1.75rem_1fr] items-baseline text-[1.0625rem]"><strong className="text-xl text-accent">{index + 1}</strong><span>{step}</span></li>
              ))}
            </ol>
          </section>
        ) : null}
        {move.tips.length > 0 ? (
          <section className="rounded-3xl bg-surface px-5 py-4">
            <h2 className="text-lg font-bold">{t("exercise.cues")}</h2>
            <ul lang="en" className="mt-1 space-y-1.5 text-muted">{move.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
          </section>
        ) : null}
        <a href={search} target="_blank" rel="noreferrer" className={btn.text}>{t("exercise.watch")}</a>
      </div>
    </article>
  );
}

function Worked({ colour, names, strong = false }: { colour: string; names: string[]; strong?: boolean }) {
  return <span className={`flex items-center gap-2 ${strong ? "font-bold" : ""}`}><span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-full ${colour}`} />{names.join(", ")}</span>;
}
