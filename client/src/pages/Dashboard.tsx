import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { exerciseBySlug } from "@shared/exercises";
import { useAuth } from "../auth";
import { photos } from "../content/studio";
import { pick, useLocale, youtubeThumb } from "../lib";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 24, stiffness: 280 },
  },
};

const slideIn = {
  hidden: { opacity: 0, x: -16 },
  show: {
    opacity: 1,
    x: 0,
    transition: { type: "spring" as const, damping: 26, stiffness: 300 },
  },
};

export function Dashboard() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  if (!session) return null;
  const { user, plan } = session;

  if (!plan) {
    return (
      <motion.section
        className="max-w-xl"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 260 }}
      >
        <h1 className="font-display text-5xl">{t("dash.hello", { name: user.name })}</h1>
        <p className="mt-4 text-2xl">{t("dash.emptyTitle")}</p>
        <p className="mt-2 text-mist">{t("dash.emptyBody")}</p>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, type: "spring", damping: 22, stiffness: 260 }}
        >
          <Link to="/quiz" className="mt-6 inline-block rounded-full bg-lime px-5 py-3 font-medium text-ink">
            {t("dash.start")}
          </Link>
        </motion.div>
      </motion.section>
    );
  }

  const weekday = new Date().getDay();
  const today = plan.days.find((day) => day.weekday === weekday);

  return (
    <div>
      <motion.div
        className="relative overflow-hidden rounded-[28px]"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 28, stiffness: 220 }}
      >
        <img src={photos.floor} alt="" className="h-48 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
        <div className="absolute inset-0 flex items-end justify-between p-6 text-paper">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, type: "spring", damping: 24, stiffness: 260 }}
          >
            <h1 className="font-display text-4xl md:text-5xl">{t("dash.hello", { name: user.name })}</h1>
            <p className="mt-1 text-paper/80">{t(`split.${plan.split}`)}</p>
          </motion.div>
          <Link to="/quiz" className="text-sm text-paper underline">{t("dash.retake")}</Link>
        </div>
      </motion.div>

      <motion.div
        className="mt-6 grid gap-3 sm:grid-cols-3"
        variants={stagger}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={fadeUp}>
          <Stat label={t("quiz.bmi")} value={String(plan.body.bmi)} note={t(`band.${plan.body.band}`)} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label={t("dash.kcal")} value={String(plan.body.calories)} note={t("progress.calorieNote")} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Stat label={t("dash.protein")} value={`${plan.body.proteinG} g`} />
        </motion.div>
      </motion.div>

      <section className="mt-8">
        <motion.h2
          className="font-display text-3xl"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.22, type: "spring", damping: 24, stiffness: 280 }}
        >
          {t("dash.today")}
        </motion.h2>
        {today ? (
          <motion.div
            className="mt-4 grid gap-3 md:grid-cols-2"
            variants={stagger}
            initial="hidden"
            animate="show"
          >
            {today.items.map((item) => {
              const exercise = exerciseBySlug[item.slug];
              const thumb = youtubeThumb(exercise.youtubeId);
              return (
                <motion.div key={item.slug} variants={slideIn}>
                  <motion.div whileHover={{ y: -3, scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", damping: 22, stiffness: 320 }}>
                    <Link
                      to={`/exercises/${exercise.slug}`}
                      className="flex gap-4 rounded-3xl border border-line bg-panel p-3"
                    >
                      {thumb
                        ? <img src={thumb} alt="" className="h-24 w-36 rounded-2xl object-cover" />
                        : <div className="h-24 w-36 rounded-2xl bg-ink" />}
                      <div>
                        <p className="text-sm text-lime">{t(`muscle.${exercise.muscle}`)}</p>
                        <p className="text-lg font-medium">{pick(exercise.name, locale)}</p>
                        <p className="text-sm text-mist">{item.sets} {t("sets")} · {item.reps} · {t("rest")} {item.restSec}s</p>
                      </div>
                    </Link>
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : <p className="mt-3 text-mist">{t("dash.rest")}</p>}

        <motion.div
          className="mt-5 flex flex-wrap gap-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, type: "spring", damping: 24, stiffness: 260 }}
        >
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", damping: 22, stiffness: 380 }}>
            <Link to="/train" className="inline-block rounded-full bg-oxide px-5 py-3 text-paper">{t("plan.log")}</Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", damping: 22, stiffness: 380 }}>
            <Link to="/studio" className="inline-block rounded-full border border-line px-5 py-3">{t("nav.studio")}</Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", damping: 22, stiffness: 380 }}>
            <Link to="/coach" className="inline-block rounded-full border border-line px-5 py-3">{t("nav.coach")}</Link>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-3xl border border-line bg-panel p-4">
      <p className="text-sm text-mist">{label}</p>
      <p className="font-display text-4xl">{value}</p>
      {note ? <p className="mt-2 line-clamp-3 text-xs text-mist">{note}</p> : null}
    </div>
  );
}
