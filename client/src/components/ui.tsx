import type { ReactNode } from "react";

/* Shared shapes, so every screen presses and reads the same way. */
export const btn = {
  work: "inline-flex min-h-15 items-center justify-center gap-2 rounded-[20px] bg-work px-6 text-lg font-bold text-on-work transition-transform active:scale-[0.98] disabled:opacity-50",
  solid: "inline-flex min-h-15 items-center justify-center gap-2 rounded-[20px] bg-solid px-6 text-lg font-bold text-on-solid transition-transform active:scale-[0.98] disabled:opacity-50",
  line: "inline-flex min-h-15 items-center justify-center gap-2 rounded-[20px] border-2 border-ink px-6 text-lg font-bold transition-transform active:scale-[0.98]",
  small: "inline-flex min-h-11 items-center justify-center rounded-2xl bg-solid px-4 font-bold text-on-solid",
  text: "inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4",
};

export const field = "w-full min-h-13 rounded-2xl border-2 border-line bg-surface px-4 text-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none";

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`min-h-11 shrink-0 rounded-full px-4 font-bold whitespace-nowrap ${active ? "bg-solid text-on-solid" : "bg-surface text-ink"}`}>
      {children}
    </button>
  );
}

export function Logo({ onBlue = false }: { onBlue?: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 16h5v6H2zM9.5 9h5v13h-5z" fill={onBlue ? "#ffffff" : "var(--color-accent)"} />
      <path d="M17 2h5v20h-5z" fill="var(--color-work)" />
    </svg>
  );
}

export function PageTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <header>
      <h1 className="display text-[2.875rem] sm:text-6xl">{children}</h1>
      {note ? <p className="mt-2 max-w-2xl text-muted">{note}</p> : null}
    </header>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <section className="max-w-xl">
      <h1 className="display text-5xl sm:text-6xl">{title}</h1>
      <p className="mt-3 text-lg text-muted">{body}</p>
      <div className="mt-6">{action}</div>
    </section>
  );
}
