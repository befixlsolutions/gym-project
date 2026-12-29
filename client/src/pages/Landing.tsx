import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth";
import { HeaderCluster } from "../components/HeaderTools";
import { PriceCards } from "../components/PriceCards";
import { Credit } from "../components/Shell";
import { btn, Logo } from "../components/ui";
import { useLocale } from "../lib";
import { Motion } from "../motion/Motion";

const steps = [
  { slug: "dumbbell-curl", week: 1, height: "clamp(2.4rem, 5vw, 4rem)", speed: 0.9 },
  { slug: "walking-lunge", week: 4, height: "clamp(3.9rem, 10vw, 8.4rem)", speed: 0.8 },
  { slug: "goblet-squat", week: 8, height: "clamp(5.6rem, 18vw, 14.75rem)", speed: 1 },
  { slug: "dumbbell-shoulder-press", week: 12, height: "clamp(7.5rem, 27vw, 22.25rem)", speed: 0.7 },
];

const shown = [
  { slug: "dumbbell-rdl", key: "rdl", joints: false },
  { slug: "hip-thrust", key: "thrust", joints: false },
  { slug: "barbell-row", key: "row", joints: true },
];

const wrap = "mx-auto w-full max-w-[77.5rem] px-5 sm:px-6";
const heading = "display text-[clamp(2.5rem,5.6vw,4.5rem)]";

export function Landing() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const member = Boolean(session?.user);
  const start = member ? "/app" : "/register";

  return (
    <div>
      <section className="grid min-h-[40rem] overflow-hidden bg-rest text-white lg:min-h-[53.75rem]">
        <div className={`${wrap} relative z-10 col-start-1 row-start-1 self-start pt-4`}>
          <header className="flex items-center justify-between gap-4">
            <Link to="/" className="flex min-h-11 items-center gap-2 text-2xl font-bold"><Logo onBlue />{t("brand")}</Link>
            <nav aria-label={t("nav.label")} className="hidden gap-6 text-lg md:flex">
              <a href="#moves" className="flex min-h-11 items-center">{t("landing.navMoves")}</a>
              <a href="#session" className="flex min-h-11 items-center">{t("landing.navSessions")}</a>
              <a href="#price" className="flex min-h-11 items-center">{t("landing.navPrice")}</a>
            </nav>
            <HeaderCluster onBlue />
          </header>
          <h1 className="display mt-8 max-w-[46rem] text-[clamp(3.5rem,9.4vw,7.6rem)] leading-[0.88] sm:mt-10">{t("landing.heroTitle")}</h1>
          <p className="mt-5 max-w-[28rem] text-lg sm:text-xl">{t("landing.heroBody")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={start} className="inline-flex min-h-16 items-center rounded-[22px] bg-white px-7 text-xl font-bold text-[#0e1a30] transition-transform active:scale-[0.98]">
              {member ? t("landing.openToday") : t("landing.heroStart")}
            </Link>
          </div>
        </div>
        <ol className={`${wrap} col-start-1 row-start-1 grid grid-cols-4 items-end gap-1.5 self-end pt-[27.5rem] sm:gap-2 sm:pt-[26rem] lg:pt-0`}>
          {steps.map((step) => (
            <li key={step.slug}>
              <div className="-mb-1.5 h-[clamp(6.25rem,19vw,15.6rem)]"><Motion slug={step.slug} tone="dark" speed={step.speed} decorative /></div>
              <div className="rounded-t-[18px] bg-[#ff6a2e] px-2.5 py-2.5 text-[clamp(0.8125rem,1.7vw,1.3rem)] leading-tight font-bold text-on-work sm:px-4" style={{ height: step.height }}>{t("landing.week", { week: step.week })}</div>
            </li>
          ))}
        </ol>
      </section>

      <main>
        <section id="moves" className={`${wrap} scroll-mt-6 pt-20 lg:pt-24`}>
          <h2 className={`${heading} max-w-3xl`}>{t("landing.movesTitle")}</h2>
          <p className="mt-4 max-w-xl text-lg">{t("landing.movesBody")}</p>
          <div className="mt-8 grid gap-3.5 md:grid-cols-3">
            {shown.map((move) => (
              <figure key={move.slug} className="rounded-[30px] bg-stage p-5">
                <div className="h-72"><Motion slug={move.slug} joints={move.joints} /></div>
                <figcaption className="mt-3"><strong className="block text-2xl leading-tight">{t(`landing.${move.key}Name`)}</strong>{t(`landing.${move.key}Note`)}</figcaption>
              </figure>
            ))}
          </div>
          <Link to="/exercises" className={`${btn.text} mt-4 text-lg`}>{t("landing.allMoves")}</Link>
        </section>

        <section id="session" className={`${wrap} grid scroll-mt-6 gap-3.5 pt-20 md:grid-cols-2 lg:pt-24`}>
          <div className="flex min-h-[21rem] flex-col justify-between gap-8 rounded-[34px] bg-work p-7 text-on-work lg:min-h-[26rem]">
            <h2 className="display text-[clamp(3.25rem,7vw,5.75rem)] leading-[0.88]">{t("landing.liftTitle")}</h2>
            <p className="max-w-md text-xl">{t("landing.liftBody")}</p>
          </div>
          <div className="relative min-h-[21rem] overflow-hidden rounded-[34px] bg-night text-white lg:min-h-[26rem]">
            <div className="absolute inset-x-0 bottom-0 h-[68%] bg-rest" />
            <div className="relative flex min-h-[inherit] flex-col justify-between gap-8 p-7">
              <h2 className="display text-[clamp(3.25rem,7vw,5.75rem)] leading-[0.88]">{t("landing.restTitle")}</h2>
              <p className="max-w-md text-xl">{t("landing.restBody")}</p>
            </div>
          </div>
        </section>

        <section className={`${wrap} grid items-center gap-8 pt-20 md:grid-cols-2 lg:gap-12 lg:pt-24`}>
          <div className="h-80 rounded-[34px] bg-[#1b2943] p-6 lg:h-[27.5rem]"><Motion slug="push-up" tone="dark" joints /></div>
          <div>
            <h2 className={heading}>{t("landing.cameraTitle")}</h2>
            <p className="mt-4 max-w-lg text-lg">{t("landing.cameraBody")}</p>
          </div>
        </section>

        <section id="price" className={`${wrap} scroll-mt-6 pt-20 lg:pt-24`}>
          <h2 className={heading}>{t("landing.priceTitle")}</h2>
          <div className="mt-8"><PriceCards locale={locale} loggedIn={member} show={["desk", "coach"]} /></div>
        </section>

        <section className={`${wrap} grid gap-6 pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:pt-24`}>
          <h2 className={heading}>{t("landing.faqTitle")}</h2>
          <dl className="divide-y divide-line border-y border-line">
            {["gym", "bmi", "camera"].map((key) => (
              <div key={key} className="py-5">
                <dt className="text-xl font-bold">{t(`landing.faq.${key}Q`)}</dt>
                <dd className="mt-1.5 max-w-2xl text-lg text-muted">{t(`landing.faq.${key}A`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className={`${wrap} mt-16 flex flex-wrap justify-between gap-x-10 gap-y-3 pb-10 text-[0.9375rem] text-muted`}>
        <p className="max-w-2xl">{t("disclaimer")}</p>
        <p><Credit /></p>
      </footer>
    </div>
  );
}
