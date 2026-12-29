import type { Muscle } from "@shared/types";
import { backShapes, frontShapes, type BodyShape } from "./bodyShapes";

/** Front and back body. colour decides the fill for each muscle, base covers head, hands and knees. */
export function BodyMap({ colour, base = "var(--color-line)", label, className = "" }: {
  colour: (muscle: Muscle) => string;
  base?: string;
  label: string;
  className?: string;
}) {
  const side = (shapes: BodyShape[], x: number) => (
    <g transform={`translate(${x} 0)`}>
      {shapes.map(([muscle, d], index) => <path key={index} d={d} fill={muscle ? colour(muscle) : base} />)}
    </g>
  );
  return (
    <svg viewBox="0 -1 208 223" role="img" aria-label={label} className={`block ${className}`}>
      {side(frontShapes, 2)}
      {side(backShapes, 106)}
    </svg>
  );
}
