import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { loadClientCatalog, type CatalogExercise } from "../catalog";

const PAGE_SIZE = 8;

const cardStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.04 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 24, stiffness: 280 },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.12 },
  },
};

export function ExerciseCatalog({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const [exercises, setExercises] = useState<CatalogExercise[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [bodyPart, setBodyPart] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    loadClientCatalog()
      .then((data) => {
        if (active) setExercises(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const bodyParts = useMemo(() => {
    const names = new Set<string>();
    exercises?.forEach((exercise) => exercise.bodyParts.forEach((part) => names.add(part)));
    return ["all", ...[...names].sort()];
  }, [exercises]);

  const filtered = useMemo(() => {
    if (!exercises) return [];
    const needle = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      const partMatch = bodyPart === "all" || exercise.bodyParts.includes(bodyPart);
      if (!partMatch) return false;
      if (!needle) return true;
      const haystack = [
        exercise.name,
        ...exercise.bodyParts,
        ...exercise.targetMuscles,
        ...exercise.equipments,
      ].join(" ").toLowerCase();
      return haystack.includes(needle);
    });
  }, [exercises, query, bodyPart]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function choosePart(part: string) {
    setBodyPart(part);
    setPage(1);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section id="studio" className={embedded ? "" : "py-20"}>
      <div className={embedded ? "" : "mx-auto max-w-6xl px-4"}>
      {embedded ? null : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", damping: 26, stiffness: 220 }}
        >
          <p className="text-xs uppercase tracking-[0.22em] text-oxide">{t("landing.libraryTitle")}</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl md:text-6xl">{t("landing.libraryBody")}</h2>
        </motion.div>
      )}
      <form
        className="mt-8"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
        }}
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={t("landing.search")}
          className="w-full rounded-full border border-line bg-panel px-5 py-4 outline-none focus:border-lime"
        />
      </form>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {bodyParts.map((part) => (
          <motion.button
            key={part}
            type="button"
            onClick={() => choosePart(part)}
            whileTap={{ scale: 0.93 }}
            transition={{ type: "spring", damping: 22, stiffness: 400 }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm capitalize ${bodyPart === part ? "bg-lime text-ink" : "border border-line text-mist"}`}
          >
            {part === "all" ? t("landing.all") : part}
          </motion.button>
        ))}
      </div>

      {failed ? <p className="mt-8 text-oxide">{t("landing.failed")}</p> : null}
      {!exercises && !failed ? <p className="mt-8 text-mist">{t("landing.loading")}</p> : null}

      {exercises ? (
        <>
          <div className="mt-8 flex items-end justify-between gap-4">
            <h3 className="font-display text-3xl">{t("landing.results")}</h3>
            <p className="text-sm text-mist">{filtered.length}</p>
          </div>
          {visible.length === 0 ? <p className="mt-4 text-mist">{t("landing.none")}</p> : null}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${bodyPart}-${safePage}-${query}`}
              className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              variants={cardStagger}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              {visible.map((exercise) => (
                <motion.div
                  key={exercise.exerciseId}
                  variants={cardItem}
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", damping: 20, stiffness: 320 }}
                >
                  <Link to={`/explore/${exercise.exerciseId}`} className="group block overflow-hidden rounded-3xl border border-line bg-panel">
                    <div className="bg-white px-3 pt-3">
                      <img src={exercise.gifUrl} alt={exercise.name} loading="lazy" className="mx-auto h-52 w-full object-contain" />
                    </div>
                    <div className="px-4 pb-4">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-oxide px-2 py-1 text-[11px] capitalize text-paper">{exercise.bodyParts[0]}</span>
                        <span className="rounded-full bg-[#e6c15a] px-2 py-1 text-[11px] capitalize">{exercise.targetMuscles[0]}</span>
                      </div>
                      <h3 className="mt-3 text-lg capitalize leading-tight group-hover:underline">{exercise.name}</h3>
                      <p className="mt-1 text-xs capitalize text-mist">{exercise.equipments[0]}</p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
          {pageCount > 1 ? (
            <div className="mt-8 flex items-center justify-between">
              <motion.button
                type="button"
                disabled={safePage === 1}
                onClick={() => { setPage(safePage - 1); document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" }); }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", damping: 22, stiffness: 400 }}
                className="rounded-full border border-line px-4 py-2 disabled:opacity-30"
              >{t("back")}</motion.button>
              <p className="text-sm text-mist">{safePage} / {pageCount}</p>
              <motion.button
                type="button"
                disabled={safePage === pageCount}
                onClick={() => { setPage(safePage + 1); document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" }); }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", damping: 22, stiffness: 400 }}
                className="rounded-full bg-lime px-4 py-2 text-ink disabled:opacity-30"
              >{t("next")}</motion.button>
            </div>
          ) : null}
          <p className="mt-8 text-sm text-mist">{t("landing.credit")}</p>
        </>
      ) : null}
      </div>
    </section>
  );
}
