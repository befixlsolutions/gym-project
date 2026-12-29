import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { exerciseBySlug } from "@shared/exercises";
import { pick, useLocale } from "../lib";
import { draw, phase, viewBox, type DrawOptions } from "./rig";
import { useTheme } from "../theme";

type Props = {
  slug: string;
  tone?: "light" | "dark" | "auto";
  /** 1 is a normal rep of about four seconds. */
  speed?: number;
  joints?: boolean;
  /** Holds one position from 0 to 1 instead of moving. */
  still?: number;
  className?: string;
  /** Leave the name to nearby text. */
  decorative?: boolean;
};

const REP_MS = 4200;

/** The animated figure. Paths are updated in place, so a rep never re-renders React. It stops when it is off screen. */
export function Motion({ slug, tone = "auto", speed = 1, joints = false, still, className = "", decorative = false }: Props) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { theme } = useTheme();
  const svg = useRef<SVGSVGElement>(null);
  const cycle = useRef(0.2);
  const pace = useRef(speed);
  pace.current = speed;
  const exercise = exerciseBySlug[slug];
  const paint = tone === "auto" ? (theme === "night" ? "dark" : "light") : tone;
  const options = useMemo<DrawOptions>(() => ({ tone: paint, main: exercise?.muscle ?? "core", helpers: exercise?.secondary ?? [], joints }), [paint, exercise, joints]);
  const first = useMemo(() => draw(slug, still ?? phase(cycle.current), options), [slug, options, still]);

  useEffect(() => {
    const node = svg.current;
    if (!node || still !== undefined) return;
    const paths = [...node.querySelectorAll("path")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let seen = false;

    const render = (p: number) => draw(slug, p, options).forEach((part, index) => {
      paths[index]?.setAttribute("d", part.d);
      paths[index]?.setAttribute("fill-opacity", String(part.opacity));
    });
    const tick = (now: number) => {
      const passed = last ? now - last : 0;
      if (passed > 28 || !last) {
        last = now;
        cycle.current = (cycle.current + (Math.min(passed, 100) / REP_MS) * pace.current) % 1;
        render(phase(cycle.current));
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!seen) return;
      if (reduce.matches) render(0.85);
      else frame = requestAnimationFrame(tick);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    });
    watcher.observe(node);
    reduce.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      reduce.removeEventListener("change", sync);
    };
  }, [slug, options, still]);

  const label = exercise ? t("motion.label", { name: pick(exercise.name, locale) }) : undefined;
  return (
    <svg ref={svg} viewBox={viewBox(slug)} className={`block h-full w-full ${className}`} {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}>
      {first.map((part, index) => (
        <path key={index} d={part.d} fill={part.fill} fillOpacity={part.opacity} stroke={part.stroke} strokeWidth={part.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
