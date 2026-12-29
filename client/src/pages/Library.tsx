import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exercises, muscles } from "@shared/exercises";
import type { Muscle } from "@shared/types";
import { HeaderCluster } from "../components/HeaderTools";
import { pick, useLocale, youtubeThumb } from "../lib";
import { useAuth } from "../auth";

export function Library() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const [params, setParams] = useSearchParams();
  const muscle = params.get("muscle");
  const selected = muscles.includes(muscle as Muscle) ? muscle as Muscle : null;
  const visible = selected ? exercises.filter((exercise) => exercise.muscle === selected) : exercises;

  return (
    <div>
      <PublicBar />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-5xl">{t("library.title")}</h1>
        <p className="mt-2 text-mist">{t("library.count", { count: visible.length })}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Filter active={!selected} onClick={() => setParams({})} label={t("library.all")} />
          {muscles.map((item) => (
            <Filter key={item} active={selected === item} onClick={() => setParams({ muscle: item })} label={t(`muscle.${item}`)} />
          ))}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((exercise) => {
            const thumb = youtubeThumb(exercise.youtubeId);
            return (
              <Link key={exercise.slug} to={`/exercises/${exercise.slug}`} className="overflow-hidden rounded-3xl border border-line bg-panel">
                {thumb ? <img src={thumb} alt="" className="h-44 w-full object-cover" /> : <div className="flex h-44 items-end bg-ink p-4 font-display text-3xl">{t(`muscle.${exercise.muscle}`)}</div>}
                <div className="p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-lime">{t(`muscle.${exercise.muscle}`)}</p>
                  <h2 className="mt-1 text-xl">{pick(exercise.name, locale)}</h2>
                  <p className="mt-2 text-sm text-mist">{exercise.youtubeId ? t(exercise.videoKind === "exact" ? "library.exact" : "library.pattern") : t("exercise.missing")}</p>
                </div>
              </Link>
            );
          })}
        </div>
        {!session?.user ? <p className="mt-8 text-sm text-mist">{t("disclaimer")}</p> : null}
      </div>
    </div>
  );
}

function Filter({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full px-3 py-1.5 text-sm ${active ? "bg-lime text-ink" : "border border-line text-mist"}`}>
      {label}
    </button>
  );
}

export function PublicBar() {
  const { t } = useTranslation();
  const { session } = useAuth();
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-moss/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to={session?.user ? "/app" : "/"} className="font-display text-2xl">{t("brand")}</Link>
        <div className="flex items-center gap-3 text-sm">
          {session?.user ? (
            <nav className="hidden items-center gap-3 sm:flex">
              <Link to="/studio" className="text-mist hover:text-oxide">{t("nav.studio")}</Link>
              <Link to="/app" className="text-mist hover:text-oxide">{t("nav.today")}</Link>
              <Link to="/plan" className="text-mist hover:text-oxide">{t("nav.plan")}</Link>
            </nav>
          ) : null}
          <HeaderCluster />
        </div>
      </div>
    </header>
  );
}
