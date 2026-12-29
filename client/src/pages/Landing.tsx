import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ExerciseCatalog } from "../components/ExerciseCatalog";
import { PriceCards } from "../components/PriceCards";
import { loadClientCatalog, type CatalogExercise } from "../catalog";
import { mocks, studioCopy } from "../content/studio";
import { HeaderCluster } from "../components/HeaderTools";
import { useAuth } from "../auth";
import { useLocale } from "../lib";

const inView = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, damping: 26, stiffness: 220 },
  },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 24, stiffness: 260 },
  },
};

export function Landing() {
  const { t } = useTranslation();
  const locale = useLocale();
  const copy = studioCopy(locale);
  const { session } = useAuth();
  const start = session?.user ? "/quiz" : "/register";
  const [featured, setFeatured] = useState<CatalogExercise | null>(null);

  useEffect(() => {
    let active = true;
    loadClientCatalog()
      .then((exercises) => {
        if (!active) return;
        const bench = exercises.find((exercise) => exercise.name.toLowerCase().includes("barbell bench"));
        setFeatured(bench ?? exercises.find((exercise) => exercise.bodyParts.includes("chest")) ?? exercises[0] ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink/80 text-paper backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3">
          <a href="#top" className="font-display text-2xl">{t("brand")}</a>
          <nav className="flex flex-1 gap-4 overflow-x-auto text-sm text-mist">
            <a href="#studio" className="hover:text-paper">{copy.navStudio}</a>
            <a href="#method" className="hover:text-paper">{copy.navMethod}</a>
            <a href="#programs" className="hover:text-paper">{copy.navPrograms}</a>
            <a href="#pricing" className="hover:text-paper">{t("nav.pricing")}</a>
          </nav>
          <HeaderCluster onDark />
          <Link to={session?.user ? "/studio" : start} className="rounded-full bg-lime px-4 py-2 text-sm font-medium text-ink">{session?.user ? t("nav.studio") : copy.start}</Link>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
        >
          <motion.p variants={cardItem} className="text-xs uppercase tracking-[0.28em] text-oxide">{copy.kicker}</motion.p>
          <motion.h1 variants={cardItem} className="mt-4 max-w-xl font-display text-5xl leading-[1.02] md:text-7xl">{copy.title}</motion.h1>
          <motion.p variants={cardItem} className="mt-6 max-w-lg text-lg text-mist">{copy.lede}</motion.p>
          <motion.div variants={cardItem} className="mt-8 flex flex-wrap gap-3">
            <motion.a
              href="#studio"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", damping: 22, stiffness: 380 }}
              className="rounded-full bg-lime px-5 py-3 font-medium text-ink"
            >{copy.browse}</motion.a>
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", damping: 22, stiffness: 380 }}
            >
              <Link to={start} className="inline-block rounded-full border border-line px-5 py-3">{copy.start}</Link>
            </motion.div>
          </motion.div>
          <motion.p variants={cardItem} className="mt-6 text-sm text-mist">{copy.heroNote}</motion.p>
        </motion.div>

        <motion.div
          className="grid grid-cols-[1.15fr_0.85fr] items-end gap-3"
          initial={{ opacity: 0, x: 24, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 0.18, type: "spring", damping: 24, stiffness: 200 }}
        >
          <figure className="overflow-hidden rounded-[36px] p-2.5" style={{ background: mocks[0].board }}>
            <img src={mocks[0].src} alt={mocks[0].alt} className="h-[540px] w-full rounded-[28px] object-cover object-[center_20%]" />
          </figure>
          <div className="flex flex-col gap-3">
            <figure className="overflow-hidden rounded-[28px] p-2" style={{ background: mocks[3].board }}>
              <img src={mocks[3].src} alt={mocks[3].alt} className="h-44 w-full rounded-[20px] object-cover" />
            </figure>
            <motion.aside
              className="rounded-[28px] bg-paper p-2.5 text-ink shadow-xl"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, type: "spring", damping: 22, stiffness: 240 }}
            >
              <div className="overflow-hidden rounded-2xl bg-white">
                {featured ? (
                  <img src={featured.gifUrl} alt={featured.name} className="h-40 w-full object-contain" />
                ) : (
                  <div className="h-40 animate-pulse bg-neutral-100" />
                )}
              </div>
              <div className="px-1 pb-1 pt-2">
                <p className="text-xs uppercase tracking-[0.14em] text-ink/50">{locale === "hi" ? "एनिमेशन" : "Animation"}</p>
                <p className="mt-1 capitalize font-display text-xl leading-tight">{featured?.name ?? "Barbell bench press"}</p>
              </div>
            </motion.aside>
          </div>
        </motion.div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-line bg-ink text-paper">
        <motion.div
          className="mx-auto grid max-w-6xl sm:grid-cols-2 lg:grid-cols-4"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
        >
          {copy.stats.map(([value, label]) => (
            <motion.div key={label} variants={cardItem} className="border-line px-6 py-8 sm:border-l first:border-l-0">
              <p className="font-display text-4xl text-lime">{value}</p>
              <p className="mt-2 text-sm text-mist">{label}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Method */}
      <section id="method" className="mx-auto max-w-6xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", damping: 26, stiffness: 220 }}
        >
          <p className="text-xs uppercase tracking-[0.22em] text-lime">{copy.methodKicker}</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl md:text-6xl">{copy.methodTitle}</h2>
        </motion.div>
        <motion.div
          className="mt-10 grid gap-4 md:grid-cols-2"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
        >
          {copy.method.map((step, index) => (
            <motion.article
              key={step.n}
              variants={cardItem}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", damping: 22, stiffness: 300 }}
              className="overflow-hidden rounded-[28px] border border-line bg-panel"
            >
              <div className="p-3" style={{ background: mocks[index].board }}>
                <img src={mocks[index].src} alt={mocks[index].alt} className="h-80 w-full rounded-[20px] object-contain" />
              </div>
              <div className="p-6">
                <p className="font-display text-3xl text-lime">{step.n}</p>
                <h3 className="mt-2 text-2xl">{step.title}</h3>
                <p className="mt-3 text-mist">{step.body}</p>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </section>

      {/* Programs */}
      <section id="programs" className="bg-paper py-20 text-ink">
        <div className="mx-auto max-w-6xl px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
          >
            <p className="text-xs uppercase tracking-[0.22em] text-oxide">{copy.programKicker}</p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl md:text-6xl">{copy.programTitle}</h2>
          </motion.div>
          <motion.div
            className="mt-10 grid gap-4 md:grid-cols-2"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-40px" }}
          >
            {copy.programs.map((program) => (
              <motion.article
                key={program.name}
                variants={cardItem}
                whileHover={{ y: -3, scale: 1.01 }}
                transition={{ type: "spring", damping: 22, stiffness: 300 }}
                className="rounded-[28px] border border-ink/10 bg-white p-6"
              >
                <h3 className="font-display text-3xl">{program.name}</h3>
                <p className="mt-2 text-ink/70">{program.who}</p>
                <p className="mt-4">{program.work}</p>
                <p className="mt-3 text-sm text-ink/60">{program.food}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Week planner */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-20 lg:grid-cols-[0.8fr_1.2fr]">
        <motion.div
          variants={inView}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
        >
          <p className="text-xs uppercase tracking-[0.22em] text-lime">{copy.weekKicker}</p>
          <h2 className="mt-3 font-display text-4xl md:text-5xl">{copy.weekTitle}</h2>
          <p className="mt-4 text-mist">{copy.weekNote}</p>
          <figure className="mt-6 overflow-hidden rounded-[28px] p-2.5" style={{ background: mocks[3].board }}>
            <img src={mocks[3].src} alt={mocks[3].alt} className="h-72 w-full rounded-[20px] object-cover" />
          </figure>
        </motion.div>
        <motion.div
          className="grid gap-3 sm:grid-cols-2"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
        >
          {copy.days.map((entry) => {
            const [day, focus, moves] = entry as [string, string, string[]];
            return (
              <motion.article
                key={day}
                variants={cardItem}
                whileHover={{ y: -3 }}
                transition={{ type: "spring", damping: 22, stiffness: 300 }}
                className="rounded-[28px] border border-line p-5"
              >
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-2xl">{day}</h3>
                  <span className="text-sm text-lime">{focus}</span>
                </div>
                <ol className="mt-4 space-y-2 text-sm text-mist">
                  {moves.map((move, index) => (
                    <li key={move}><span className="mr-2 text-oxide">{index + 1}</span>{move}</li>
                  ))}
                </ol>
              </motion.article>
            );
          })}
        </motion.div>
      </section>

      <ExerciseCatalog />

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", damping: 26, stiffness: 220 }}
        >
          <p className="text-xs uppercase tracking-[0.22em] text-lime">{locale === "hi" ? "कीमत" : "Pricing"}</p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl md:text-6xl">{locale === "hi" ? "डेस्क मुफ़्त है। कोच तुम्हारे प्लान पर ₹799 का महीना है।" : "Desk is free. Coach is ₹799 a month, written on your plan."}</h2>
          <p className="mt-4 max-w-2xl text-mist">{locale === "hi" ? "कार्ड नहीं कटता। कैमरा जाँच लॉग पर है। फ़्लोर अभी भी बिकता नहीं।" : "A card is not charged. The camera check is on the log. Floor is still not for sale."}</p>
        </motion.div>
        <div className="mt-10">
          <PriceCards locale={locale} loggedIn={Boolean(session?.user)} />
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
          >
            <p className="text-xs uppercase tracking-[0.22em] text-lime">{copy.faqKicker}</p>
            <h2 className="mt-3 font-display text-4xl">{copy.faqTitle}</h2>
          </motion.div>
          <motion.div
            className="mt-8 divide-y divide-line"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-40px" }}
          >
            {copy.faq.map(([question, answer]) => (
              <motion.article key={question} variants={cardItem} className="grid gap-2 py-5 md:grid-cols-[0.8fr_1.2fr]">
                <h3 className="text-lg">{question}</h3>
                <p className="text-mist">{answer}</p>
              </motion.article>
            ))}
          </motion.div>
          <p className="mt-10 text-sm text-mist">{copy.photoCredit}</p>
          <p className="mt-2 text-sm text-mist">{t("disclaimer")}</p>
        </div>
      </section>
    </div>
  );
}
