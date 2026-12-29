import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PriceCards } from "../components/PriceCards";
import { useAuth } from "../auth";
import { coachBrief } from "../content/coach";
import { useLocale } from "../lib";

export function CoachPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const hi = locale === "hi";
  const plan = session?.plan ?? null;
  const profile = session?.profile ?? null;

  if (!plan || !profile) {
    return (
      <div>
        <h1 className="font-display text-5xl">{hi ? "कोच" : "Coach"}</h1>
        <p className="mt-3 max-w-xl text-mist">{hi ? "कोच उसी हफ़्ते पर बोलता है जो क्विज़ लिखती है। पहले हफ़्ता बनवाओ।" : "The coach speaks on the week the quiz writes. Build that week first."}</p>
        <Link to="/quiz" className="mt-5 inline-block rounded-full bg-lime px-5 py-3 font-medium text-ink">{t("dash.start")}</Link>
      </div>
    );
  }

  const brief = coachBrief(plan, profile, locale);

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.18em] text-oxide">{hi ? "कोच · तुम्हारा प्लान" : "Coach · your plan"}</p>
      <h1 className="mt-2 font-display text-5xl">{t(`split.${plan.split}`)}</h1>
      <p className="mt-4 max-w-2xl text-lg">{brief.week}</p>
      <p className="mt-3 max-w-2xl text-mist">{brief.food}</p>
      <div className="mt-8 space-y-4">
        {brief.days.map((day) => (
          <article key={`${day.weekday}-${day.focus}`} className="rounded-[28px] border border-line bg-panel p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl">{t(`weekday.${day.weekday}`)}</h2>
              <span className="text-sm text-lime">{t(`focus.${day.focus}`)}</span>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label={hi ? "शुरुआत" : "Open"} body={day.open} />
              <Row label={hi ? "काम" : "Work"} body={day.work} />
              <Row label={hi ? "बंद" : "Close"} body={day.close} />
              <Row label={hi ? "ध्यान" : "Watch"} body={day.watch} />
            </dl>
            <Link to="/train" className="mt-4 inline-block text-sm text-oxide underline">{t("plan.log")}</Link>
          </article>
        ))}
      </div>
      <section className="mt-14">
        <h2 className="font-display text-4xl">{hi ? "इस कोच की कीमत" : "What this coach costs"}</h2>
        <p className="mt-3 max-w-2xl text-sm text-mist">
          {hi
            ? "ऊपर का नोट कोच वाला महीना है। चेकआउट कार्ड नहीं काटता। कैमरा जाँच लॉग पर है, और फ़्लोर अभी भी बिकता नहीं।"
            : "The note above is the Coach month. Checkout does not charge a card. The camera check is on the log, and Floor is still not for sale."}
        </p>
        <div className="mt-6">
          <PriceCards locale={locale} loggedIn />
        </div>
      </section>
    </div>
  );
}

function Row({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <dt className="text-oxide">{label}</dt>
      <dd className="mt-1">{body}</dd>
    </div>
  );
}
