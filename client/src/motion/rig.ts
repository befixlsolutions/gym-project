/**
 * Aaroh motion figure.
 * Each exercise is a pose function: p runs from 0 (start) to 1 (hardest point) and returns joint positions.
 * The drawing is built from those joints, so it has no pixels to blur and no media licence to track.
 * Bones keep their length, so scripts/check-motion.ts can catch a broken pose.
 */

export type Pt = { x: number; y: number };
export type RigMuscle = "chest" | "back" | "shoulders" | "biceps" | "triceps" | "quads" | "hamstrings" | "glutes" | "calves" | "core";
export type Load = "none" | "goblet" | "side" | "end" | "hammer" | "overhead" | "bar" | "ghostbar" | "backbar";

export type Pose = {
  view: "side" | "front";
  sh: Pt; hp: Pt; kn: Pt; an: Pt; el: Pt; w: Pt;
  fsh: Pt; fhp: Pt; fkn: Pt; fan: Pt; fel: Pt; fw: Pt;
  up: Pt; fr: Pt; headUp: Pt;
  foot: number; farFoot: number;
  load: Load;
  hipBar?: boolean;
  set: Prop[];
};

type Prop = { d: string; tone: "bench" | "gear" };
export type RigPart = { d: string; fill: string; opacity: number; stroke: string; width: number };
export type Tone = "light" | "dark";

export const BONE = { thigh: 76, shin: 74, torso: 94, upper: 54, fore: 50 };
const RAD = Math.PI / 180;

const pt = (x: number, y: number): Pt => ({ x, y });
const add = (a: Pt, b: Pt, k = 1): Pt => pt(a.x + b.x * k, a.y + b.y * k);
const mix = (a: Pt, b: Pt, p: number): Pt => pt(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Degrees clockwise from straight up. */
const dir = (deg: number): Pt => pt(Math.sin(deg * RAD), -Math.cos(deg * RAD));
const r1 = (value: number) => Math.round(value * 10) / 10;
const str = (p: Pt) => `${r1(p.x)} ${r1(p.y)}`;

function axis(a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const u = pt(dx / length, dy / length);
  return { u, n: pt(u.y, -u.x), length };
}

/** Middle joint of a two-bone limb. bend 1 is the front of the body, -1 the back. */
function joint(a: Pt, b: Pt, l1: number, l2: number, bend: 1 | -1): Pt {
  const { u, n, length } = axis(a, b);
  const d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(length, l1 + l2 - 0.2));
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  return add(add(a, u, k), n, bend * Math.sqrt(Math.max(0, l1 * l1 - k * k)));
}
const knee = (hip: Pt, ankle: Pt, bend: 1 | -1 = 1) => joint(hip, ankle, BONE.thigh, BONE.shin, bend);
const elbow = (shoulder: Pt, wrist: Pt, bend: 1 | -1 = -1) => joint(shoulder, wrist, BONE.upper, BONE.fore, bend);

/* ---------- scenery ---------- */

const rect = (x: number, y: number, w: number, h: number, r = 5) =>
  `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
function bench(x: number, y: number, w: number): Prop[] {
  return [
    { d: rect(x, y, w, 20), tone: "bench" },
    { d: `M${x + 12} ${y + 20}h14V352h-14ZM${x + w - 26} ${y + 20}h14V352h-14Z`, tone: "bench" },
  ];
}
function rack(x: number, y: number): Prop[] {
  return [
    { d: rect(x - 5, y, 10, 352 - y, 4), tone: "bench" },
    { d: disc(pt(x, y), 7), tone: "gear" },
  ];
}
const mat = (x: number, w: number): Prop[] => [{ d: rect(x, 348, w, 8, 4), tone: "bench" }];

/* ---------- pose builders ---------- */

type StandOptions = {
  hip: Pt;
  lean: number;
  ankle?: Pt;
  farAnkle?: Pt;
  hand: (shoulder: Pt, up: Pt, fr: Pt) => Pt;
  farHand?: (shoulder: Pt, up: Pt, fr: Pt) => Pt;
  elbowAt?: (shoulder: Pt, up: Pt, fr: Pt) => Pt;
  bend?: 1 | -1;
  load?: Load;
  /** How much of the torso lean the head undoes. 1 keeps the eyes level. */
  level?: number;
  foot?: number;
  farFoot?: number;
  set?: Prop[];
};

function stand(o: StandOptions): Pose {
  const up = dir(o.lean);
  const fr = pt(-up.y, up.x);
  const sh = add(o.hip, up, BONE.torso);
  const fsh = add(sh, pt(-7, -2));
  const fhp = add(o.hip, pt(-5, -2));
  const an = o.ankle ?? pt(204, 336);
  const fan = o.farAnkle ?? pt(194, 332);
  const w = o.hand(sh, up, fr);
  const fw = (o.farHand ?? o.hand)(fsh, up, fr);
  const bend = o.bend ?? -1;
  return {
    view: "side",
    sh, hp: o.hip, kn: knee(o.hip, an), an, w, el: o.elbowAt ? o.elbowAt(sh, up, fr) : elbow(sh, w, bend),
    fsh, fhp, fkn: knee(fhp, fan), fan, fw, fel: o.elbowAt ? o.elbowAt(fsh, up, fr) : elbow(fsh, fw, bend),
    up, fr, headUp: dir(o.lean * (1 - (o.level ?? 0.5))),
    foot: o.foot ?? 0, farFoot: o.farFoot ?? 0, load: o.load ?? "none", set: o.set ?? [],
  };
}

type LieOptions = {
  shoulder: Pt;
  /** Torso angle above the floor at the hip end, in degrees. */
  rise: number;
  ankle: Pt;
  farAnkle?: Pt;
  hand: Pt;
  farHand?: Pt;
  bend?: 1 | -1;
  load?: Load;
  hipBar?: boolean;
  tuck?: number;
  foot?: number;
  farFoot?: number;
  set?: Prop[];
};

/** On the back, head on the left. */
function lie(o: LieOptions): Pose {
  const along = pt(Math.cos(o.rise * RAD), -Math.sin(o.rise * RAD));
  const up = pt(-along.x, -along.y);
  const fr = pt(along.y, -along.x);
  const hp = add(o.shoulder, along, BONE.torso);
  const fsh = add(o.shoulder, pt(-4, -4));
  const fhp = add(hp, pt(-4, -3));
  const fan = o.farAnkle ?? add(o.ankle, pt(-9, -4));
  const farHand = o.farHand ?? add(o.hand, pt(-4, -4));
  return {
    view: "side",
    sh: o.shoulder, hp, kn: knee(hp, o.ankle), an: o.ankle, w: o.hand, el: elbow(o.shoulder, o.hand, o.bend ?? -1),
    fsh, fhp, fkn: knee(fhp, fan), fan, fw: farHand, fel: elbow(fsh, farHand, o.bend ?? -1),
    up, fr, headUp: add(up, fr, o.tuck ?? 0.12), foot: o.foot ?? 0, farFoot: o.farFoot ?? 0,
    load: o.load ?? "none", hipBar: o.hipBar, set: o.set ?? [],
  };
}

/** Face down on the hands, one straight line from ankle to shoulder. */
function prone(ankle: Pt, angle: number, hand: Pt, fold?: { elbowAt: Pt }): Pose {
  const along = pt(Math.cos(angle * RAD), -Math.sin(angle * RAD));
  const fr = pt(-along.y, along.x);
  const kn = add(ankle, along, BONE.shin);
  const hp = add(kn, along, BONE.thigh);
  const sh = add(hp, along, BONE.torso);
  const fsh = add(sh, pt(-6, -4));
  const farHand = add(hand, pt(-9, -3));
  return {
    view: "side",
    sh, hp, kn, an: ankle, w: hand, el: fold ? fold.elbowAt : elbow(sh, hand),
    fsh, fhp: add(hp, pt(-4, -3)), fkn: add(kn, pt(-5, -3)), fan: add(ankle, pt(-6, -2)), fw: farHand,
    fel: fold ? add(fold.elbowAt, pt(-9, -3)) : elbow(fsh, farHand),
    up: along, fr, headUp: add(along, fr, -0.1), foot: 62 * RAD, farFoot: 62 * RAD, load: "none", set: mat(24, 340),
  };
}

const hang = (sh: Pt) => add(sh, pt(7, 100));

/* ---------- the 30 exercises ---------- */

export const POSES: Record<string, (p: number) => Pose> = {
  "barbell-back-squat": (p) => stand({
    hip: mix(pt(198, 190), pt(146, 272), p), lean: lerp(5, 36, p), level: 0.7, load: "backbar",
    elbowAt: (sh, up, fr) => add(sh, add(add(pt(0, 0), up, -0.93), fr, -0.36), BONE.upper),
    hand: (sh, up, fr) => add(add(sh, up, -1), fr, -25),
  }),
  "goblet-squat": (p) => stand({
    hip: mix(pt(198, 190), pt(150, 276), p), lean: lerp(4, 27, p), level: 0.6, load: "goblet",
    hand: (sh, up, fr) => add(add(sh, up, -30), fr, 38),
  }),
  "bodyweight-squat": (p) => stand({
    hip: mix(pt(200, 188), pt(146, 268), p), lean: lerp(2, 33, p), level: 0.7,
    hand: (sh) => add(sh, mix(pt(44, 88), pt(99, 14), p)),
  }),
  "walking-lunge": (p) => stand({
    hip: mix(pt(190, 204), pt(184, 260), p), lean: lerp(2, 5, p), ankle: pt(256, 336), farAnkle: pt(102, 318), farFoot: 52 * RAD,
    hand: hang,
  }),
  "bulgarian-split-squat": (p) => stand({
    hip: mix(pt(192, 202), pt(182, 256), p), lean: lerp(5, 13, p), ankle: pt(238, 336), farAnkle: pt(94, 260), farFoot: 62 * RAD,
    hand: hang, set: bench(38, 280, 92),
  }),
  "romanian-deadlift": (p) => stand({
    hip: mix(pt(200, 190), pt(166, 200), p), lean: lerp(3, 70, p), level: 0.35, load: "bar",
    hand: (sh) => add(sh, mix(pt(16, 101), pt(-20, 100), p)),
  }),
  "dumbbell-rdl": (p) => stand({
    hip: mix(pt(200, 190), pt(168, 199), p), lean: lerp(3, 72, p), level: 0.35, load: "side",
    hand: (sh) => add(sh, mix(pt(9, 102), pt(-22, 100), p)),
  }),
  "hip-thrust": (p) => {
    const rise = lerp(-47, 1, p);
    const along = pt(Math.cos(rise * RAD), -Math.sin(rise * RAD));
    const shoulder = pt(112, 232);
    const hip = add(shoulder, along, BONE.torso);
    return lie({
      shoulder, rise, ankle: pt(268, 336), farAnkle: pt(258, 332), hipBar: true, tuck: 0.25 + 0.45 * p,
      hand: add(add(hip, pt(along.y, -along.x), 25), along, -8), farHand: add(add(hip, pt(along.y, -along.x), 25), along, -8),
      set: bench(42, 246, 106),
    });
  },
  "glute-bridge": (p) => lie({
    shoulder: pt(112, 330), rise: lerp(-2, 25, p), ankle: pt(258, 337), hand: pt(212, 340), farHand: pt(208, 338), tuck: 0.1,
    set: mat(48, 250),
  }),
  "standing-calf-raise": (p) => {
    const rise = 15 * p;
    const o = stand({
      hip: pt(200, 187 - rise), lean: 2, ankle: pt(202 + 3 * p, 335 - rise), farAnkle: pt(193 + 3 * p, 332 - rise),
      foot: 31 * p * RAD, farFoot: 31 * p * RAD, hand: hang, set: [{ d: rect(178, 352, 86, 9, 4), tone: "bench" }],
    });
    return o;
  },
  "barbell-bench-press": (p) => lie({
    shoulder: pt(112, 244), rise: -1, ankle: pt(262, 336), hand: mix(pt(118, 142), pt(146, 212), p), load: "bar", tuck: 0.05,
    set: bench(56, 262, 180),
  }),
  "dumbbell-bench-press": (p) => lie({
    shoulder: pt(112, 244), rise: -1, ankle: pt(262, 336), hand: mix(pt(116, 142), pt(142, 214), p), load: "end", tuck: 0.05,
    set: bench(56, 262, 180),
  }),
  "push-up": (p) => prone(pt(66, 322), lerp(19.2, 7, p), pt(290, 340)),
  "floor-press": (p) => lie({
    shoulder: pt(112, 328), rise: -1, ankle: pt(258, 337), hand: mix(pt(117, 226), pt(160, 288), p), load: "end", tuck: 0.05,
    set: mat(48, 250),
  }),
  "pull-up": (p) => {
    const bar = pt(206, -10);
    const o = stand({
      hip: mix(pt(203, 186), pt(210, 126), p), lean: lerp(1, -9, p), ankle: mix(pt(176, 322), pt(178, 260), p), farAnkle: mix(pt(168, 318), pt(170, 256), p),
      foot: 38 * RAD, farFoot: 38 * RAD, hand: () => bar, level: 1.2, set: [{ d: rect(150, -18, 112, 9, 4), tone: "bench" }, { d: disc(bar, 7), tone: "gear" }],
    });
    return o;
  },
  "inverted-row": (p) => {
    const a = lerp(16, 29, p) * RAD;
    const an = pt(332, 334);
    const toHead = pt(-Math.cos(a), -Math.sin(a));
    const hp = add(an, toHead, BONE.thigh + BONE.shin - 1);
    const o = lie({
      shoulder: add(hp, toHead, BONE.torso), rise: -(a / RAD), ankle: an, hand: pt(118, 170), farHand: pt(118, 170),
      foot: -50 * RAD, farFoot: -50 * RAD, tuck: 0.08, set: rack(118, 170),
    });
    return o;
  },
  "barbell-row": (p) => stand({
    hip: pt(168, 198), lean: 50, level: 0.35, load: "bar", hand: (sh) => add(sh, mix(pt(0, 102), pt(-34, 58), p)),
  }),
  "one-arm-row": (p) => {
    const hip = pt(158, 200);
    const o = stand({
      hip, lean: 76, level: 0.25, ankle: pt(134, 336), load: "side",
      hand: (sh) => add(sh, mix(pt(2, 101), pt(-50, 34), p)), farHand: () => pt(272, 268), set: bench(140, 274, 190),
    });
    /* Far knee rests on the bench, shin along it. */
    o.fkn = add(o.fhp, dir(176), BONE.thigh);
    o.fan = add(o.fkn, dir(-91), BONE.shin);
    o.farFoot = 96 * RAD;
    return { ...o, noFarLoad: true } as Pose;
  },
  "overhead-press": (p) => stand({
    hip: pt(200, 190), lean: lerp(-2, 1, p), level: 0.4, load: "ghostbar", hand: (sh) => add(sh, mix(pt(25, -14), pt(4, -103), p)),
  }),
  "dumbbell-shoulder-press": (p) => stand({
    hip: pt(200, 190), lean: lerp(-1, 1, p), level: 0.4, load: "end", hand: (sh) => add(sh, mix(pt(27, -20), pt(5, -103), p)),
  }),
  "lateral-raise": (p) => front(lerp(7, 82, p)),
  "rear-delt-fly": (p) => {
    const reach = Math.cos(lerp(0, 74, p) * RAD);
    const drop = (sh: Pt) => add(sh, pt(2 + 4 * p, 101 * reach));
    const o = stand({ hip: pt(164, 200), lean: 74, level: 0.3, load: "side", hand: drop, elbowAt: (sh) => add(sh, pt(-3, 54 * reach)) });
    return o;
  },
  "pike-push-up": (p) => {
    const ankle = pt(108, 330);
    const leg = lerp(63.6, 53, p) * RAD;
    const hp = add(ankle, pt(Math.cos(leg), -Math.sin(leg)), BONE.thigh + BONE.shin - 1);
    const down = lerp(127, 133, p);
    const sh = add(hp, dir(down), BONE.torso);
    const w = pt(306, 340);
    const up = dir(down);
    const fr = pt(-up.y, up.x);
    const fsh = add(sh, pt(-6, -4));
    const fan = add(ankle, pt(-7, -2));
    const fhp = add(hp, pt(-5, -2));
    const fw = pt(297, 337);
    return {
      view: "side", sh, hp, kn: knee(hp, ankle), an: ankle, w, el: elbow(sh, w), fsh, fhp, fkn: knee(fhp, fan), fan, fw, fel: elbow(fsh, fw),
      up, fr, headUp: add(up, fr, 0.25), foot: 30 * RAD, farFoot: 30 * RAD, load: "none", set: mat(70, 282),
    };
  },
  "dumbbell-curl": (p) => curl(p, "end"),
  "hammer-curl": (p) => curl(p, "hammer"),
  "overhead-triceps-extension": (p) => {
    const at = (sh: Pt) => add(sh, dir(9), BONE.upper);
    return stand({
      hip: pt(200, 190), lean: 1, level: 0.4, load: "overhead", elbowAt: at,
      hand: (sh) => add(at(sh), dir(lerp(-138, -4, p)), BONE.fore),
    });
  },
  "diamond-push-up": (p) => prone(pt(66, 322), lerp(18.6, 7, p), pt(272, 340)),
  "plank": (p) => {
    const lift = 9 + 0.8 * Math.sin(p * Math.PI);
    const o = prone(pt(42, 322), lift, pt(334, 340), { elbowAt: pt(0, 0) });
    o.el = add(o.sh, pt(0, BONE.upper));
    o.w = add(o.el, pt(BONE.fore - 0.5, 4));
    o.fel = add(o.fsh, pt(0, BONE.upper));
    o.fw = add(o.fel, pt(BONE.fore - 0.5, 4));
    return o;
  },
  "dead-bug": (p) => {
    const shoulder = pt(132, 330);
    return lie({
      shoulder, rise: -1, ankle: pt(300, 254), farAnkle: mix(pt(296, 250), pt(372, 312), p), tuck: 0.05,
      hand: add(shoulder, dir(lerp(3, -80, p)), 102), farHand: add(shoulder, pt(4, -104)), foot: -60 * RAD, farFoot: lerp(-60, -70, p) * RAD,
      set: mat(56, 270),
    });
  },
  "bird-dog": (p) => {
    const hp = pt(176, 262);
    const up = dir(76);
    const fr = pt(-up.y, up.x);
    const sh = add(hp, up, BONE.torso);
    const w = pt(268, 340);
    const fsh = add(sh, pt(-6, -4));
    const fhp = add(hp, pt(-5, -2));
    const kn = add(hp, dir(lerp(182, 266, p)), BONE.thigh);
    const an = add(kn, dir(lerp(270, 268, p)), BONE.shin);
    const fkn = add(fhp, dir(181), BONE.thigh);
    const fw = add(fsh, dir(lerp(178, 84, p)), 101);
    return {
      view: "side", sh, hp, kn, an, w, el: elbow(sh, w), fsh, fhp, fkn, fan: add(fkn, dir(270), BONE.shin), fw, fel: elbow(fsh, fw),
      up, fr, headUp: dir(84), foot: 98 * RAD, farFoot: 98 * RAD, load: "none", set: mat(60, 250),
    };
  },
};

function curl(p: number, load: Load): Pose {
  const at = (sh: Pt) => add(sh, pt(-1, BONE.upper));
  return stand({
    hip: pt(200, 190), lean: 1, load, elbowAt: at,
    hand: (sh) => add(at(sh), dir(180 - lerp(10, 142, p)), BONE.fore),
  });
}

/** Seen from the front, for moves that travel sideways. */
function front(arm: number): Pose {
  const c = 200;
  const out = (deg: number, side: 1 | -1, base: Pt, length: number) => add(base, pt(Math.sin(deg * RAD) * side, Math.cos(deg * RAD)), length);
  const sh = pt(c + 33, 104);
  const fsh = pt(c - 33, 104);
  const el = out(arm, 1, sh, BONE.upper);
  const fel = out(arm, -1, fsh, BONE.upper);
  return {
    view: "front", sh, fsh, hp: pt(c + 15, 192), fhp: pt(c - 15, 192), kn: pt(c + 21, 266), fkn: pt(c - 21, 266), an: pt(c + 23, 338), fan: pt(c - 23, 338),
    el, fel, w: out(Math.max(0, arm - 6), 1, el, BONE.fore), fw: out(Math.max(0, arm - 6), -1, fel, BONE.fore),
    up: pt(0, -1), fr: pt(1, 0), headUp: pt(0, -1), foot: 0, farFoot: 0, load: "end", set: [],
  };
}

/* ---------- drawing ---------- */

const TONES = {
  light: { body: "#8FA5C4", far: "#6C83A5", lit: "#A9BBD4", hair: "#12213B", shoe: "#FFFFFF", sole: "#12213B", gear: "#12213B", gearFar: "#3A4C6B", hot: "#FF5A1F", warm: "#FFB08E", shade: "#12213B", shadeO: 0.12, bench: "#B4C6DC", bone: "#12213B" },
  dark: { body: "#AFC0DA", far: "#6F83A4", lit: "#C8D5E8", hair: "#44587C", shoe: "#FFFFFF", sole: "#44587C", gear: "#F1F5FB", gearFar: "#93A4BF", hot: "#FF6A2E", warm: "#F2A585", shade: "#000000", shadeO: 0.35, bench: "#33466B", bone: "#FFFFFF" },
} as const;

const SHOE = "M-9,-8C-13,0 -15,8 -14,14L33,14C35,8 30,3 20,1C13,-1 9,-5 8,-9Z";
const SOLE = "M-14,12L33,12L32,17L-13,17Z";
const DUMBBELL = "M-9,-3L9,-3L9,3L-9,3ZM-22,-9L-10,-9L-10,9L-22,9ZM10,-9L22,-9L22,9L10,9ZM-27,-6L-22,-6L-22,6L-27,6ZM22,-6L27,-6L27,6L22,6Z";
const FACE = "M-17,-4C-17,-18 -8,-24 2,-24C13,-24 19,-16 19,-7C19,-4 22,0 21,3C20,5 18,5 18,8C18,14 15,19 9,20C3,21 -2,19 -5,15C-13,13 -17,5 -17,-4Z";
const HAIR = "M-17,-4C-17,-18 -8,-24 2,-24C10,-24 16,-20 18,-13C8,-15 -3,-12 -4,-3C-5,3 -8,8 -13,8C-16,5 -17,1 -17,-4Z";

function disc(c: Pt, r: number) {
  return `M${r1(c.x - r)} ${r1(c.y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
}
function place(origin: Pt, angle: number, path: string) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x: string, y: string) => str(pt(origin.x + Number(x) * c - Number(y) * s, origin.y + Number(x) * s + Number(y) * c)));
}
function limb(a: Pt, b: Pt, ra: number, rb: number, f1: number, f2: number, b1: number, b2: number) {
  const { u, n, length } = axis(a, b);
  const at = (t: number, off: number) => str(add(add(a, u, length * t), n, off));
  return `M${at(0, ra)}C${at(0.33, f1)} ${at(0.68, f2)} ${at(1, rb)}A${rb} ${rb} 0 0 1 ${at(1, -rb)}C${at(0.68, -b2)} ${at(0.33, -b1)} ${at(0, -ra)}A${ra} ${ra} 0 0 1 ${at(0, ra)}Z`;
}
function belly(a: Pt, b: Pt, t0: number, t1: number, i0: number, i1: number, out: number, inner: number) {
  const { u, n, length } = axis(a, b);
  const at = (t: number, off: number) => str(add(add(a, u, length * t), n, off));
  const dt = t1 - t0;
  return `M${at(t0, i0)}C${at(t0 + dt * 0.25, out)} ${at(t0 + dt * 0.7, out)} ${at(t1, i1)}C${at(t0 + dt * 0.7, inner)} ${at(t0 + dt * 0.25, inner)} ${at(t0, i0)}Z`;
}

export type DrawOptions = { tone: Tone; main: RigMuscle; helpers: RigMuscle[]; joints: boolean };

export function draw(move: string, p: number, options: DrawOptions): RigPart[] {
  const pose = (POSES[move] ?? POSES["bodyweight-squat"])(p) as Pose & { noFarLoad?: boolean };
  const T = TONES[options.tone];
  const out: RigPart[] = [];
  const put = (d: string, fill: string, opacity = 1, stroke = "none", width = 0) => out.push({ d, fill, opacity, stroke, width });

  const xs = [pose.an.x, pose.fan.x, pose.hp.x, pose.sh.x];
  const low = Math.max(pose.an.y, pose.fan.y, pose.hp.y, pose.w.y);
  const left = Math.min(...xs) - 24;
  const right = Math.max(...xs) + 34;
  const half = (right - left) / 2;
  put(`M${r1(left)} 354a${r1(half)} 6 0 1 1 ${r1(2 * half)} 0a${r1(half)} 6 0 1 1 ${r1(-2 * half)} 0Z`, T.shade, low > 300 ? T.shadeO : T.shadeO * 0.5);
  pose.set.forEach((item) => put(item.d, item.tone === "gear" ? T.gear : T.bench));

  if (options.joints) return skeleton(pose, T, out);

  const glow = (muscle: RigMuscle) =>
    options.main === muscle ? { fill: T.hot, opacity: 0.8 + 0.2 * p }
      : options.helpers.includes(muscle) ? { fill: T.warm, opacity: 0.8 + 0.2 * p }
        : { fill: T.lit, opacity: 0.5 };
  const muscle = (name: RigMuscle, d: string) => {
    const g = glow(name);
    put(d, g.fill, g.opacity);
  };
  if (pose.view === "front") return drawFront(pose, T, out, muscle);

  const leg = (h: Pt, k: Pt, a: Pt, foot: number, near: boolean) => {
    const c = near ? T.body : T.far;
    put(limb(h, k, 23, 13.5, 27, 19, 25, 17), c);
    put(limb(k, a, 13, 7.5, 13, 9, 20, 10), c);
    put(place(a, foot, SHOE), near ? T.shoe : T.lit);
    put(place(a, foot, SOLE), T.sole);
    if (!near) return;
    muscle("quads", belly(h, k, 0.1, 0.94, 14, 9, 27, 3));
    muscle("hamstrings", belly(h, k, 0.26, 0.96, -14, -9, -23, -3));
    put(disc(k, 7.5), T.lit, 0.5);
    muscle("calves", belly(k, a, 0.08, 0.66, -9, -8, -20, -2));
  };
  const arm = (s: Pt, e: Pt, w: Pt, near: boolean) => {
    const c = near ? T.body : T.far;
    put(limb(e, w, 9.5, 6.5, 13, 8, 11, 8), c);
    put(limb(s, e, 14, 9.5, 16, 12, 16, 12), c);
    put(disc(w, 8), c);
    if (!near) return;
    muscle("biceps", belly(s, e, 0.3, 0.94, 8, 5, 15, 1));
    muscle("triceps", belly(s, e, 0.22, 0.95, -9, -5, -16, -1));
    muscle("shoulders", belly(add(s, pose.up, 12), e, 0, 0.54, 0, 0, 17, -15));
  };
  const load = (w: Pt, e: Pt, far: boolean) => {
    const g = far ? T.gearFar : T.gear;
    const fore = axis(e, w).u;
    switch (pose.load) {
      case "side": put(place(add(w, pt(0, 4)), 0, DUMBBELL), g); break;
      case "hammer": put(place(w, Math.atan2(fore.y, fore.x) + Math.PI / 2, DUMBBELL), g); break;
      case "end": put(disc(w, 15), g); put(disc(w, 9), "none", 1, far ? T.gear : T.far, 2); break;
      case "overhead": if (!far) put(place(add(w, fore, 12), Math.atan2(fore.y, fore.x), DUMBBELL), g); break;
      case "bar": if (!far) { put(disc(w, 27), g, 0.94); put(disc(w, 18), "none", 1, T.far, 2); put(disc(w, 4), T.lit); } break;
      case "ghostbar": if (!far) { put(disc(w, 25), g, 0.28, g, 3); put(disc(w, 5), g); } break;
      default:
    }
  };

  if (pose.load === "backbar") put(disc(add(add(pose.sh, pose.up, 5), pose.fr, -17), 30), T.gear, 0.3, T.gear, 3);
  arm(pose.fsh, pose.fel, pose.fw, false);
  if (!pose.noFarLoad) load(pose.fw, pose.fel, true);
  leg(pose.fhp, pose.fkn, pose.fan, pose.farFoot, false);

  const head = add(add(pose.sh, pose.headUp, 45), pose.fr, 3);
  const tilt = Math.atan2(pose.headUp.x, -pose.headUp.y);
  put(limb(head, add(pose.sh, pose.up, 2), 9, 12, 9, 10, 9, 13), T.far);
  put(limb(pose.sh, pose.hp, 19, 21, 33, 15, 26, 13), T.body);
  muscle("chest", belly(pose.sh, pose.hp, 0.02, 0.42, 9, 9, 30, 6));
  muscle("core", belly(pose.sh, pose.hp, 0.44, 0.96, 9, 12, 20, 5));
  muscle("back", belly(pose.sh, pose.hp, 0.08, 0.68, -7, -6, -23, 0));
  put(place(head, tilt, FACE), T.body);
  put(place(head, tilt, HAIR), T.hair, 0.92);

  leg(pose.hp, pose.kn, pose.an, pose.foot, true);
  const thigh = axis(pose.hp, pose.kn);
  const torso = axis(pose.sh, pose.hp);
  const rear = pt(-(thigh.n.x + torso.n.x), -(thigh.n.y + torso.n.y));
  const reach = Math.hypot(rear.x, rear.y) || 1;
  const seat = add(pose.hp, rear, 9 / reach);
  muscle("glutes", limb(add(seat, torso.u, -9), add(seat, thigh.u, 10), 13, 13, 11, 11, 17, 17));

  if (pose.hipBar) {
    const bar = add(pose.hp, pose.fr, 27);
    put(disc(bar, 32), T.gear, 0.94);
    put(disc(bar, 22), "none", 1, T.far, 2);
    put(disc(bar, 5), T.lit);
  }
  if (pose.load === "goblet") put(place(add(pose.w, pose.fr, 3), Math.atan2(pose.up.x, -pose.up.y) + Math.PI / 2, DUMBBELL), T.gear);
  arm(pose.sh, pose.el, pose.w, true);
  load(pose.w, pose.el, false);
  if (pose.load === "backbar") put(disc(add(add(pose.sh, pose.up, 5), pose.fr, -17), 6), T.gear);
  return out;
}

function drawFront(pose: Pose, T: (typeof TONES)[Tone], out: RigPart[], muscle: (name: RigMuscle, d: string) => void): RigPart[] {
  const put = (d: string, fill: string, opacity = 1, stroke = "none", width = 0) => out.push({ d, fill, opacity, stroke, width });
  const c = (pose.sh.x + pose.fsh.x) / 2;
  const legs: [Pt, Pt, Pt, 1 | -1][] = [[pose.fhp, pose.fkn, pose.fan, -1], [pose.hp, pose.kn, pose.an, 1]];
  for (const [h, k, a, side] of legs) {
    put(limb(h, k, 19, 12, 22, 16, 22, 16), T.body);
    put(limb(k, a, 12, 8, 16, 9, 16, 9), T.body);
    muscle("quads", belly(h, k, 0.12, 0.92, 9 * side, 5 * side, 17 * side, -7 * side));
    put(place(a, 0, side === 1 ? "M-10,-4L10,-4C14,4 18,10 18,16L-10,16Z" : "M10,-4L-10,-4C-14,4 -18,10 -18,16L10,16Z"), T.shoe);
    put(place(a, 0, side === 1 ? "M-10,14L18,14L18,18L-10,18Z" : "M10,14L-18,14L-18,18L10,18Z"), T.sole);
  }
  put(`M${c - 11} 76L${c + 11} 76L${c + 13} 96L${c - 13} 96Z`, T.far);
  put(`M${c - 38} 96C${c - 20} 88 ${c + 20} 88 ${c + 38} 96C${c + 42} 124 ${c + 27} 150 ${c + 27} 172C${c + 29} 190 ${c + 34} 196 ${c + 32} 206L${c - 32} 206C${c - 34} 196 ${c - 29} 190 ${c - 27} 172C${c - 27} 150 ${c - 42} 124 ${c - 38} 96Z`, T.body);
  muscle("chest", `M${c - 3} 104C${c - 24} 98 ${c - 34} 108 ${c - 30} 122C${c - 24} 132 ${c - 10} 130 ${c - 3} 124ZM${c + 3} 104C${c + 24} 98 ${c + 34} 108 ${c + 30} 122C${c + 24} 132 ${c + 10} 130 ${c + 3} 124Z`);
  muscle("core", `M${c - 13} 138L${c + 13} 138L${c + 11} 190L${c - 11} 190Z`);
  put(`M${c - 18} 50C${c - 18} 32 ${c - 10} 26 ${c} 26C${c + 10} 26 ${c + 18} 32 ${c + 18} 50C${c + 18} 66 ${c + 9} 76 ${c} 76C${c - 9} 76 ${c - 18} 66 ${c - 18} 50Z`, T.body);
  put(`M${c - 18} 52C${c - 20} 30 ${c - 10} 24 ${c} 24C${c + 10} 24 ${c + 20} 30 ${c + 18} 52C${c + 14} 42 ${c + 8} 39 ${c} 39C${c - 8} 39 ${c - 14} 42 ${c - 18} 52Z`, T.hair, 0.92);
  const arms: [Pt, Pt, Pt, 1 | -1][] = [[pose.fsh, pose.fel, pose.fw, -1], [pose.sh, pose.el, pose.w, 1]];
  for (const [s, e, w, side] of arms) {
    put(limb(e, w, 9.5, 6.5, 12, 8, 12, 8), T.body);
    put(limb(s, e, 14, 9.5, 16, 12, 16, 12), T.body);
    put(disc(w, 8), T.body);
    muscle("biceps", belly(s, e, 0.4, 0.95, -5 * side, -4 * side, -12 * side, 5 * side));
    muscle("shoulders", belly(add(s, pt(-6 * side, -9)), e, 0, 0.56, 0, 0, 17 * side, -11 * side));
    put(disc(w, 14), T.gear);
    put(disc(w, 8.5), "none", 1, T.far, 2);
  }
  return out;
}

function skeleton(pose: Pose, T: (typeof TONES)[Tone], out: RigPart[]): RigPart[] {
  const put = (d: string, fill: string, opacity = 1, stroke = "none", width = 0) => out.push({ d, fill, opacity, stroke, width });
  const line = (a: Pt, b: Pt, colour: string, width = 5) => put(`M${str(a)}L${str(b)}`, "none", 1, colour, width);
  const head = pose.view === "front" ? pt((pose.sh.x + pose.fsh.x) / 2, 52) : add(pose.sh, pose.headUp, 44);
  const far = pose.view === "front" ? T.bone : T.far;
  line(pose.fsh, pose.fel, far, 4);
  line(pose.fel, pose.fw, far, 4);
  line(pose.fhp, pose.fkn, far, 4);
  line(pose.fkn, pose.fan, far, 4);
  line(pose.sh, pose.fsh, T.bone);
  line(pose.sh, pose.hp, T.bone);
  if (pose.view === "front") line(pose.fsh, pose.fhp, T.bone);
  line(pose.hp, pose.fhp, T.bone);
  line(pose.view === "front" ? pt(head.x, pose.sh.y) : pose.sh, head, T.bone);
  line(pose.sh, pose.el, T.bone);
  line(pose.el, pose.w, T.bone);
  line(pose.hp, pose.kn, T.hot, 7);
  line(pose.kn, pose.an, T.hot, 7);
  [pose.sh, pose.el, pose.w, head].forEach((point) => put(disc(point, 6), T.bone));
  [pose.hp, pose.kn, pose.an].forEach((point) => put(disc(point, 9), T.hot, 1, T.bone, 3));
  return out;
}

const boxes = new Map<string, string>();

/** One steady frame per exercise that holds the whole movement. */
export function viewBox(move: string): string {
  const known = boxes.get(move);
  if (known) return known;
  const pose = POSES[move] ?? POSES["bodyweight-squat"];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const o = pose(p);
    const head = o.view === "front" ? pt(200, 50) : add(o.sh, o.headUp, 45);
    const pad = (point: Pt, by: number) => { xs.push(point.x - by, point.x + by); ys.push(point.y - by, point.y + by); };
    pad(head, 28);
    const grip = o.load === "none" ? 12 : o.load === "bar" || o.load === "ghostbar" ? 32 : 26;
    pad(o.w, grip);
    [o.el, o.fw, o.fel].forEach((point) => pad(point, 14));
    [o.sh, o.hp, o.kn].forEach((point) => pad(point, 26));
    [o.an, o.fan].forEach((point) => { pad(point, 26); xs.push(point.x - 36, point.x + 38); });
    if (o.hipBar) pad(add(o.hp, o.fr, 27), 36);
    if (o.load === "backbar") pad(add(o.sh, o.fr, -17), 36);
  }
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const box = `${r1(x)} ${r1(y)} ${r1(Math.max(...xs) - x)} ${r1(Math.max(366, ...ys) - y)}`;
  boxes.set(move, box);
  return box;
}

/** Position in the rep for a cycle value from 0 to 1: down, a short hold, up, a short rest. */
export function phase(c: number): number {
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (c < 0.45) return ease(c / 0.45);
  if (c < 0.55) return 1;
  if (c < 0.85) return 1 - ease((c - 0.55) / 0.3);
  return 0;
}
