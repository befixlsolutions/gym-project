import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { WeightLog } from "@shared/types";
import { api } from "../../api";
import { useAuth } from "../../auth";
import { number, shortDate, todayISO, useLocale } from "../../lib";
import { btn, field } from "../ui";

const DAY = 24 * 60 * 60 * 1000;
const time = (iso: string) => Date.parse(`${iso}T12:00:00`);

export function WeightCard() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session, refresh } = useAuth();
  const [weights, setWeights] = useState<WeightLog[] | null>(null);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "invalid" | "failed" | "saved">("idle");
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setWeights((await api<{ weights: WeightLog[] }>("/api/weights")).weights);
    } catch {
      setLoadFailed(true);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    const weightKg = Math.round(Number(value.replace(",", ".")) * 10) / 10;
    if (value.trim() === "" || !(weightKg >= 35 && weightKg <= 250)) {
      setStatus("invalid");
      return;
    }
    setStatus("busy");
    try {
      await api("/api/weights", { method: "POST", body: JSON.stringify({ weightKg, loggedOn: todayISO() }) });
    } catch {
      setStatus("failed");
      return;
    }
    setValue("");
    setStatus("saved");
    await Promise.all([load(), refresh()]);
  }

  const latest = weights?.[weights.length - 1];
  const current = latest?.weightKg ?? session?.profile?.weightKg;
  const from = latest && weights?.find((item) => time(item.loggedOn) >= time(latest.loggedOn) - 31 * DAY);
  const change = latest && from && from.loggedOn !== latest.loggedOn ? Math.round((latest.weightKg - from.weightKg) * 10) / 10 : null;
  const trend = change === null || !from ? t("progress.weightFirst")
    : change === 0 ? t("progress.weightSame", { date: shortDate(from.loggedOn, locale) })
      : t(change > 0 ? "progress.weightUp" : "progress.weightDown", { kg: number(Math.abs(change)), date: shortDate(from.loggedOn, locale) });

  return (
    <section className="rounded-[30px] bg-surface p-5" aria-labelledby="weight">
      <h2 id="weight" className="text-lg font-bold">{t("progress.bodyWeight")}</h2>
      {current ? (
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-2.5"><span className="figure-number text-5xl">{number(current)} kg</span><span className="text-muted">{trend}</span></p>
      ) : null}
      {weights && weights.length > 1 ? <WeightLine weights={weights} /> : null}
      {loadFailed ? <p role="alert" className="mt-3">{t("progress.loadFailed")} <button type="button" onClick={() => void load()} className={btn.text}>{t("progress.retry")}</button></p> : null}
      <form onSubmit={(event) => void save(event)} className="mt-4">
        <label htmlFor="weight-now" className="text-[0.9375rem] text-muted">{t("progress.weightLabel")}</label>
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            id="weight-now"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => { setValue(event.target.value); setStatus("idle"); }}
            placeholder={current ? number(current) : "70"}
            aria-invalid={status === "invalid"}
            aria-describedby="weight-status"
            className={field}
          />
          <button type="submit" disabled={status === "busy"} className={`${btn.small} min-h-13 px-5`}>{t("progress.weight")}</button>
        </div>
        <p id="weight-status" role="status" className={`mt-1.5 text-[0.9375rem] ${status === "invalid" || status === "failed" ? "font-bold" : "text-muted"}`}>
          {status === "invalid" ? t("progress.weightInvalid") : status === "failed" ? t("progress.weightFailed") : status === "saved" ? t("progress.weightSaved") : ""}
        </p>
      </form>
    </section>
  );
}

function WeightLine({ weights }: { weights: WeightLog[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const width = 520;
  const height = 132;
  const pad = 10;
  const kilos = weights.map((item) => item.weightKg);
  const low = Math.min(...kilos);
  const high = Math.max(...kilos);
  const start = time(weights[0].loggedOn);
  const span = time(weights[weights.length - 1].loggedOn) - start;
  const points = weights.map((item, index) => ({
    x: pad + (span > 0 ? (time(item.loggedOn) - start) / span : index / (weights.length - 1)) * (width - 2 * pad),
    y: high === low ? height / 2 : pad + ((high - item.weightKg) / (high - low)) * (height - 2 * pad),
  }));
  const end = points[points.length - 1];
  const first = weights[0];
  const last = weights[weights.length - 1];

  return (
    <figure className="mt-4">
      <div className="flex gap-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="min-w-0 flex-1" role="img" aria-label={t("progress.weightChart", { from: number(first.weightKg), fromDate: shortDate(first.loggedOn, locale), to: number(last.weightKg), toDate: shortDate(last.loggedOn, locale) })}>
          <polyline points={points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ")} fill="none" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={end.x} cy={end.y} r="8" fill="var(--color-work)" />
        </svg>
        {high > low ? <div aria-hidden="true" className="flex flex-col justify-between text-sm text-muted"><span>{number(high)}</span><span>{number(low)}</span></div> : null}
      </div>
      <figcaption className="mt-1 flex justify-between text-sm text-muted"><span>{shortDate(first.loggedOn, locale)}</span><span>{shortDate(last.loggedOn, locale)}</span></figcaption>
    </figure>
  );
}
