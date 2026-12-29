import { useId, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { foodById, foods, type Food } from "@shared/foods";
import type { FoodEntry } from "@shared/types";
import { useAuth } from "../auth";
import { useFoodDay } from "../components/track/useFoodDay";
import { btn, field, PageTitle } from "../components/ui";
import { number, pick, shortDate, todayISO, toISO, useLocale } from "../lib";

const QUICK = ["chicken-curry", "boiled-egg", "rajma", "moong-dal", "roti", "salted-lassi"];
const MAX_ITEMS = 60;
const MAX_QTY = 50;

function shift(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function FoodPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { session } = useAuth();
  const [date, setDate] = useState(todayISO);
  const { items, change, loadFailed, saveFailed, reload, resend } = useFoodDay(date);
  const today = todayISO();
  const body = session?.plan?.body;

  const list = items ?? [];
  const eaten = Math.round(list.reduce((sum, item) => sum + item.proteinG * item.qty, 0));
  const kcal = Math.round(list.reduce((sum, item) => sum + item.kcal * item.qty, 0));
  const left = body ? body.proteinG - eaten : 0;
  const share = body ? Math.min(100, (eaten / body.proteinG) * 100) : 0;
  const isToday = date === today;
  const dayName = isToday ? t("nav.today") : date === shift(today, -1) ? t("food.yesterday") : `${t(`weekday.${new Date(`${date}T12:00:00`).getDay()}`)}, ${shortDate(date, locale)}`;
  const full = list.length >= MAX_ITEMS;

  function add(entry: Omit<FoodEntry, "qty">) {
    change((now) => {
      const same = now.find((item) => item.key === entry.key);
      if (same) return now.map((item) => (item === same ? { ...item, qty: Math.min(MAX_QTY, item.qty + 1) } : item));
      return now.length >= MAX_ITEMS ? now : [{ ...entry, qty: 1 }, ...now];
    });
  }
  function step(key: string, by: 1 | -1) {
    change((now) => now.map((item) => (item.key === key ? { ...item, qty: Math.min(MAX_QTY, item.qty + by) } : item)).filter((item) => item.qty > 0));
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-2 lg:gap-x-12">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-7">
        <div>
          <DayPicker label={dayName} onBack={() => setDate(shift(date, -1))} onNext={isToday ? null : () => setDate(shift(date, 1))} />
          <div className="mt-3">
            <PageTitle note={!items ? undefined : body ? t("food.note", { target: body.proteinG, kcal: number(kcal), kcalTarget: number(body.calories) }) : t("food.noteNoPlan", { kcal: number(kcal) })}>
              {!items ? t("nav.food") : body && left > 0 ? t("food.toGo", { g: left }) : t("food.total", { g: eaten })}
            </PageTitle>
          </div>
          {body && items ? <ProteinBar share={share} text={t("food.eaten", { g: eaten })} label={t("food.bar", { g: eaten, target: body.proteinG })} /> : null}
          {!body ? <p className="mt-3">{t("food.noPlan")} <Link to="/quiz" className={btn.text}>{t("dash.start")}</Link></p> : null}
        </div>
        {loadFailed ? <Notice text={t("food.loadFailed")} action={t("food.retry")} onAction={reload} /> : null}
        {saveFailed ? <Notice text={t("food.saveFailed")} action={t("food.retry")} onAction={resend} /> : null}
        {items ? <AddFood onAdd={add} full={full} /> : null}
      </div>

      <section aria-labelledby="eaten" className="lg:pt-14">
        <h2 id="eaten" className="text-lg font-bold">{isToday ? t("food.eatenToday") : t("food.eatenOn", { day: dayName })}</h2>
        {!items ? (loadFailed ? null : <p className="mt-2 text-muted">{t("loading")}</p>) : items.length === 0 ? <p className="mt-2 text-muted">{t("food.none")}</p> : (
          <ul className="mt-1 divide-y divide-line">
            {items.map((item) => {
              const known = item.foodId ? foodById[item.foodId] : undefined;
              const name = known ? pick(known.name, locale) : item.name;
              return (
                <li key={item.key} className="flex min-h-18 items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 leading-tight">
                    <strong className="block break-words">{name}</strong>
                    <span className="text-[0.9375rem] text-muted">{t("food.line", { g: number(item.proteinG * item.qty), kcal: number(Math.round(item.kcal * item.qty)) })}</span>
                  </span>
                  <span className="flex shrink-0 items-center rounded-2xl bg-surface">
                    <button type="button" onClick={() => step(item.key, -1)} aria-label={item.qty > 1 ? t("food.less", { name }) : t("food.remove", { name })} className="h-12 w-11 text-2xl font-semibold text-accent">−</button>
                    <span className="min-w-7 text-center text-lg font-bold" aria-live="polite">{number(item.qty)}</span>
                    <button type="button" onClick={() => step(item.key, 1)} disabled={item.qty >= MAX_QTY} aria-label={t("food.more", { name })} className="h-12 w-11 text-2xl font-semibold text-accent disabled:opacity-40">+</button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted">{t("food.credit")} <a href="https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-" target="_blank" rel="noreferrer" className="underline underline-offset-2">Indian Nutrient Databank</a></p>
      </section>
    </div>
  );
}

function DayPicker({ label, onBack, onNext }: { label: string; onBack: () => void; onNext: (() => void) | null }) {
  const { t } = useTranslation();
  const arrow = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface disabled:opacity-35";
  return (
    <div className="flex items-center gap-2" role="group" aria-label={t("food.day")}>
      <button type="button" onClick={onBack} aria-label={t("food.previousDay")} className={arrow}><Arrow d="M12 4l-6 6 6 6" /></button>
      <span className="min-w-28 text-center font-bold" aria-live="polite">{label}</span>
      <button type="button" onClick={() => onNext?.()} disabled={!onNext} aria-label={t("food.nextDay")} className={arrow}><Arrow d="M8 4l6 6-6 6" /></button>
    </div>
  );
}

function Arrow({ d }: { d: string }) {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

/** The text is drawn twice, so it stays readable on both sides of the filled edge. */
function ProteinBar({ share, text, label }: { share: number; text: string; label: string }) {
  const line = "absolute top-0 left-4 flex h-11 items-center text-lg font-bold whitespace-nowrap";
  return (
    <div role="img" aria-label={label} className="relative mt-4 h-11 overflow-hidden rounded-2xl bg-surface">
      <span className={line}>{text}</span>
      <div className="absolute inset-y-0 left-0 overflow-hidden rounded-2xl bg-rest text-white transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${share}%` }}><span className={line}>{text}</span></div>
    </div>
  );
}

function Notice({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border-2 border-work bg-surface px-5 py-3">
      <p className="font-semibold">{text}</p>
      <button type="button" onClick={onAction} className={btn.small}>{action}</button>
    </div>
  );
}

function AddFood({ onAdd, full }: { onAdd: (entry: Omit<FoodEntry, "qty">) => void; full: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const wanted = query.trim().toLowerCase();
  const shown = useMemo(() => {
    if (wanted) return foods.filter((food) => `${food.name.en} ${food.name.hi}`.toLowerCase().includes(wanted));
    return all ? foods : QUICK.map((id) => foodById[id]).filter((food): food is Food => Boolean(food));
  }, [wanted, all]);

  return (
    <section aria-labelledby="add">
      <h2 id="add" className="text-lg font-bold">{t("food.add")}</h2>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("food.search")} placeholder={t("food.searchHint")} className={`${field} mt-2`} />
      {full ? <p className="mt-2 font-semibold">{t("food.full")}</p> : null}
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {shown.map((food) => (
          <li key={food.id}>
            <button
              type="button"
              onClick={() => onAdd({ key: food.id, foodId: food.id, name: food.name.en, proteinG: food.proteinG, kcal: food.kcal })}
              aria-label={t("food.addOne", { name: pick(food.name, locale) })}
              className="flex h-full min-h-18 w-full items-center justify-between gap-2 rounded-[20px] bg-surface px-3.5 py-2.5 text-left transition-transform active:scale-[0.98]"
            >
              <span className="min-w-0 leading-tight"><strong className="block text-[1.0625rem]">{pick(food.name, locale)}</strong><span className="text-[0.9375rem] text-muted">{t("food.per", { g: number(food.proteinG), unit: pick(food.unit, locale) })}</span></span>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="var(--color-accent)" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true" className="shrink-0"><path d="M11 4v14M4 11h14" /></svg>
            </button>
          </li>
        ))}
      </ul>
      {wanted && shown.length === 0 ? <p className="mt-2 text-muted">{t("food.noMatch")}</p> : null}
      {!wanted ? <button type="button" aria-expanded={all} onClick={() => setAll((now) => !now)} className={`${btn.text} mt-1`}>{all ? t("food.showLess") : t("food.showAll", { count: foods.length })}</button> : null}
      <OwnFood onAdd={onAdd} />
    </section>
  );
}

function OwnFood({ onAdd }: { onAdd: (entry: Omit<FoodEntry, "qty">) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const [name, setName] = useState("");
  const [protein, setProtein] = useState("");
  const [energy, setEnergy] = useState("");
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const amount = (text: string) => (text.trim() === "" ? NaN : Math.round(Number(text.replace(",", ".")) * 10) / 10);
    const proteinG = amount(protein);
    const kcal = amount(energy);
    const clean = name.trim();
    if (!clean || !(proteinG >= 0 && proteinG <= 300) || !(kcal >= 0 && kcal <= 5000)) {
      setInvalid(true);
      return;
    }
    /* The same food typed twice becomes one line with a higher count. */
    onAdd({ key: `own:${proteinG}:${kcal}:${clean.toLowerCase()}`.slice(0, 60), name: clean, proteinG, kcal });
    setName("");
    setProtein("");
    setEnergy("");
    setInvalid(false);
  }

  return (
    <details className="mt-2 rounded-3xl bg-surface">
      <summary className="flex min-h-14 cursor-pointer items-center rounded-3xl px-5 font-bold">{t("food.own")}</summary>
      <form onSubmit={submit} className="grid grid-cols-2 gap-x-2 gap-y-3 px-5 pb-5" noValidate>
        <label htmlFor={`${id}-name`} className="col-span-2 text-[0.9375rem] text-muted">{t("food.ownName")}
          <input id={`${id}-name`} value={name} maxLength={40} onChange={(event) => setName(event.target.value)} className={`${field} mt-1`} />
        </label>
        <label htmlFor={`${id}-protein`} className="text-[0.9375rem] text-muted">{t("food.ownProtein")}
          <input id={`${id}-protein`} inputMode="decimal" autoComplete="off" value={protein} onChange={(event) => setProtein(event.target.value)} className={`${field} mt-1`} />
        </label>
        <label htmlFor={`${id}-kcal`} className="text-[0.9375rem] text-muted">{t("food.ownKcal")}
          <input id={`${id}-kcal`} inputMode="decimal" autoComplete="off" value={energy} onChange={(event) => setEnergy(event.target.value)} className={`${field} mt-1`} />
        </label>
        {invalid ? <p role="alert" className="col-span-2 font-semibold">{t("food.ownInvalid")}</p> : null}
        <button type="submit" className={`${btn.solid} col-span-2`}>{t("food.ownAdd")}</button>
      </form>
    </details>
  );
}
