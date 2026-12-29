import { Link } from "react-router-dom";
import type { Locale } from "@shared/types";
import { priceTiers, type TierId } from "../content/coach";

export function PriceCards({ locale, loggedIn }: { locale: Locale; loggedIn: boolean }) {
  const hi = locale === "hi";
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {priceTiers.map((tier) => {
        const featured = tier.id === "coach";
        return (
          <article key={tier.id} className={`flex flex-col rounded-[28px] border p-6 ${featured ? "border-oxide bg-panel" : "border-line bg-panel"}`}>
            <p className="text-sm uppercase tracking-[0.16em] text-oxide">{tier.name[locale]}</p>
            <p className="mt-3 font-display text-5xl">{tier.inr === 0 ? (hi ? "मुफ़्त" : "Free") : `₹${tier.inr.toLocaleString("en-IN")}`}</p>
            <p className="mt-2 text-sm text-mist">{tier.period[locale]}</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {tier.points[locale].map((point) => <li key={point}>{point}</li>)}
            </ul>
            <TierAction id={tier.id} open={tier.open} hi={hi} loggedIn={loggedIn} />
          </article>
        );
      })}
    </div>
  );
}

function TierAction({ id, open, hi, loggedIn }: { id: TierId; open: boolean; hi: boolean; loggedIn: boolean }) {
  if (!open) {
    return <p className="mt-6 text-sm text-mist">{hi ? "यह चरण अभी बिकता नहीं।" : "This phase is not for sale yet."}</p>;
  }
  const to = id === "coach" ? (loggedIn ? "/coach" : "/register") : (loggedIn ? "/app" : "/register");
  const label = id === "coach"
    ? (hi ? "कोच का हफ़्ता देखो" : "See the coach week")
    : (loggedIn ? (hi ? "आज खोलो" : "Open today") : (hi ? "मुफ़्त शुरू करो" : "Start free"));
  return <Link to={to} className="mt-6 inline-block rounded-full bg-lime px-4 py-2 text-sm font-medium text-ink">{label}</Link>;
}
