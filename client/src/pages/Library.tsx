import { useDeferredValue, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exercises, muscles } from "@shared/exercises";
import type { Exercise, Muscle } from "@shared/types";
import { btn, Chip, PageTitle } from "../components/ui";
import { pick, useLocale } from "../lib";
import { Motion } from "../motion/Motion";

const PAGE = 24;
const card = "flex flex-col overflow-hidden rounded-3xl bg-surface";
const grid = "mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4";

export function Library() {
  const { t, i18n } = useTranslation();
  const locale = useLocale();
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(PAGE);
  const asked = params.get("muscle") as Muscle | null;
  const muscle = asked && muscles.includes(asked) ? asked : null;
  const query = params.get("q") ?? "";
  const words = useDeferredValue(query).trim().toLowerCase();

  function update(key: "muscle" | "q", value: string | null) {
    setLimit(PAGE);
    setParams((current) => {
      if (value) current.set(key, value);
      else current.delete(key);
      return current;
    }, { replace: true });
  }

  const ours = useMemo(() => {
    const both = [i18n.getFixedT("en"), i18n.getFixedT("hi")];
    const text = (exercise: Exercise) => [
      exercise.name.en,
      exercise.name.hi,
      ...both.flatMap((say) => [exercise.muscle, ...exercise.secondary].map((item) => say(`muscle.${item}`)).concat(exercise.equipment.map((gear) => say(`gear.${gear}`)))),
    ].join(" ");
    return exercises.map((exercise) => ({ exercise, text: text(exercise).toLowerCase() }));
  }, [i18n]);

  const found = (text: string) => words.split(/\s+/).every((word) => text.includes(word));
  const coached = ours.filter(({ exercise, text }) => (!muscle || exercise.muscle === muscle) && found(text));
  const visible = coached.slice(0, limit);

  return (
    <div>
      <PageTitle>{t("library.title")}</PageTitle>
      <label className="relative mt-4 block max-w-xl">
        <span className="sr-only">{t("library.search")}</span>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-4 left-4 h-5 w-5 text-muted" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="6" />
          <path d="M13 13l4.5 4.5" />
        </svg>
        <input type="search" value={query} onChange={(event) => update("q", event.target.value || null)} placeholder={t("library.placeholder")} className="min-h-13 w-full rounded-2xl bg-surface pr-4 pl-12 text-lg text-ink placeholder:text-muted" />
      </label>
      <div role="group" aria-label={t("library.byMuscle")} className="no-bar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <Chip active={!muscle} onClick={() => update("muscle", null)}>{t("library.all")}</Chip>
        {muscles.map((item) => <Chip key={item} active={muscle === item} onClick={() => update("muscle", item)}>{t(`muscle.${item}`)}</Chip>)}
      </div>

      {visible.length > 0 ? (
        <section className="mt-6" aria-labelledby="coached">
          <h2 id="coached" className="text-xl font-bold">{t("library.coached")}</h2>
          <ul className={grid}>
            {visible.map(({ exercise }) => (
              <li key={exercise.slug} className="grid">
                <Link to={`/exercises/${exercise.slug}`} className={card}>
                  <span className="relative block aspect-[1/0.94] bg-stage"><span className="absolute inset-3"><Motion slug={exercise.slug} decorative /></span></span>
                  <CardText name={pick(exercise.name, locale)} info={[t(`muscle.${exercise.muscle}`), ...exercise.equipment.map((gear) => t(`gear.${gear}`))].join(", ")} />
                </Link>
              </li>
            ))}
          </ul>
          {coached.length > limit ? (
            <button type="button" onClick={() => setLimit((now) => now + PAGE)} className={`${btn.solid} mt-5 w-full sm:w-auto`}>{t("library.show", { count: coached.length - limit })}</button>
          ) : null}
        </section>
      ) : null}

      {coached.length === 0 ? <p role="status" className="mt-8 text-lg">{t("library.none")}</p> : null}
    </div>
  );
}

function CardText({ name, info }: { name: string; info: string }) {
  return (
    <span className="block px-3.5 pt-2.5 pb-3.5">
      <strong className="block text-[1.0625rem] leading-tight">{name}</strong>
      <span className="mt-0.5 block text-sm text-muted">{info}</span>
    </span>
  );
}
