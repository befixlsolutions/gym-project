import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Locale } from "@shared/types";
import { useBilling } from "../billing";
import { priceTiers, type TierId } from "../content/coach";
import { btn } from "./ui";

/** here marks the tier the person is already reading, so its card does not link back to the same page. */
export function PriceCards({ locale, loggedIn, show, here }: { locale: Locale; loggedIn: boolean; show: TierId[]; here?: TierId }) {
  const { t } = useTranslation();
  const { state } = useBilling();
  return (
    <div className={`grid gap-3.5 ${show.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
      {priceTiers.filter((tier) => show.includes(tier.id)).map((tier) => {
        const dark = tier.id === "coach";
        return (
          <article key={tier.id} className={`flex flex-col gap-4 rounded-[34px] p-7 ${dark ? "bg-[#0e1a30] text-white" : "bg-surface"}`}>
            <h3 className="text-2xl font-bold">{tier.name[locale]}</h3>
            <p className="figure-number text-7xl">{tier.inr === 0 ? t("price.free") : `₹${tier.inr.toLocaleString("en-IN")}`}</p>
            <p className={dark ? "text-night-muted" : "text-muted"}>{tier.period ? tier.period[locale] : t(state && state.mode !== "off" ? "price.perMonth" : "price.soon")}</p>
            <ul className="flex-1 space-y-2">
              {tier.points[locale].map((point) => <li key={point}>{point}</li>)}
            </ul>
            <Action id={tier.id} open={tier.open} loggedIn={loggedIn} here={tier.id === here} />
          </article>
        );
      })}
    </div>
  );
}

function Action({ id, open, loggedIn, here }: { id: TierId; open: boolean; loggedIn: boolean; here: boolean }) {
  const { t } = useTranslation();
  if (!open) return <p className="flex min-h-15 items-center font-bold">{t("price.closed")}</p>;
  if (here) return <p className="flex min-h-15 items-center font-bold">{t("price.here")}</p>;
  if (id === "coach") {
    return (
      <Link to={loggedIn ? "/coach" : "/register"} className="inline-flex min-h-15 items-center justify-center rounded-[20px] bg-white px-6 text-lg font-bold text-[#0e1a30]">
        {t("price.seeCoach")}
      </Link>
    );
  }
  return <Link to={loggedIn ? "/app" : "/register"} className={btn.work}>{t(loggedIn ? "price.openToday" : "price.start")}</Link>;
}
