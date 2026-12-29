import type { FormCheck } from "./types.js";

/**
 * Side-view rep rules for squat, lunge, and push-up.
 * Bands are starting geometry, not a clinical standard.
 * A rep counts only after the joint folds to the bottom and opens again.
 * One camera cannot see knee cave, bar path, or step length.
 */

export type Landmark = { x: number; y: number; visibility?: number };
export type FrameStatus = "ready" | "no_pose" | "out_of_frame" | "turn_side" | "too_far";
export type Phase = "open" | "folding" | "bottom" | "opening";
export type CueId = "depth" | "trunk" | "hip_sag" | "hip_pike" | "knees_down";
export type Side = "left" | "right";

export type LiveCue = { id: CueId; ok: boolean | null };
export type Point = { x: number; y: number };
export type Overlay = { lines: [Point, Point][]; dots: Point[] };

export type CheckerState = {
  phase: Phase;
  reps: number;
  cleanReps: number;
  side: Side | null;
  bend: number | null;
  trunk: number | null;
  line: number | null;
  knee: number | null;
  minBend: number;
  fault: CueId | null;
  missed: boolean;
  lostMs: number;
};

export type FrameReport = {
  status: FrameStatus;
  phase: Phase;
  reps: number;
  cleanReps: number;
  cues: LiveCue[];
  missedDepth: boolean;
  overlay: Overlay;
};

/**
 * A rep starts when the joint closes past fold, and counts when it opens past open again.
 * Few people lock out a push-up or stand fully tall between lunges: on real clips the elbow and knee peak near 150 to 160 degrees.
 */
const TOP: Record<FormCheck, { fold: number; open: number }> = {
  squat: { fold: 145, open: 155 },
  lunge: { fold: 138, open: 145 },
  pushup: { fold: 138, open: 145 },
};
const BOTTOM = 105;
const RISE = 125;
/** A rep survives this many milliseconds of lost or unreadable frames. */
const GAP_MS = 500;
/** How much of the last reading survives one 50 ms step. Slower cameras keep less, so the angle does not lag behind the body. */
const HOLD = 0.65;
const STEP_MS = 50;
const MIN_SPAN = 0.28;
const FRONT_RATIO = 0.62;

const LEFT = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27 };
const RIGHT = { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28 };
const EDGES: [number, number][] = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

export function emptyChecker(): CheckerState {
  return {
    phase: "open",
    reps: 0,
    cleanReps: 0,
    side: null,
    bend: null,
    trunk: null,
    line: null,
    knee: null,
    minBend: 180,
    fault: null,
    missed: false,
    lostMs: 0,
  };
}

export function jointAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (mag < 1e-6) return 0;
  const cos = Math.min(1, Math.max(-1, (abx * cbx + aby * cby) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function evaluate(
  kind: FormCheck,
  landmarks: Landmark[],
  prev: CheckerState,
  options?: {
    smooth?: boolean;
    /** Time since the last frame, in milliseconds. */
    elapsedMs?: number;
    /** Picture width divided by height. Landmarks run 0 to 1 on both sides, so angles need the real shape. */
    aspect?: number;
  },
): { report: FrameReport; state: CheckerState } {
  const elapsed = Math.min(1000, Math.max(1, options?.elapsedMs ?? STEP_MS));
  const keep = options?.smooth === false ? 0 : HOLD ** (elapsed / STEP_MS);
  const aspect = options?.aspect ?? 1;
  const overlay = overlayOf(landmarks);
  const idle: FrameReport = {
    status: "no_pose",
    phase: "open",
    reps: prev.reps,
    cleanReps: prev.cleanReps,
    cues: [],
    missedDepth: prev.missed,
    overlay,
  };

  if (!hasPose(landmarks)) {
    return { report: { ...idle, status: "no_pose" }, state: lose(prev, elapsed) };
  }
  if (isFront(landmarks, aspect)) {
    return { report: { ...idle, status: "turn_side" }, state: lose(prev, elapsed) };
  }

  const picked = kind === "lunge" ? pickLunge(landmarks, aspect) : pickSide(kind, landmarks, prev.side, aspect);
  if (!picked) {
    return { report: { ...idle, status: "out_of_frame" }, state: lose(prev, elapsed) };
  }
  if (picked.span < MIN_SPAN) {
    return { report: { ...idle, status: "too_far" }, state: { ...lose(prev, elapsed), side: picked.side } };
  }

  const bend = blend(prev.bend, picked.bend, keep);
  const trunk = picked.trunk == null ? null : blend(prev.trunk, picked.trunk, keep);
  const line = picked.line == null ? null : blend(prev.line, picked.line, keep);
  const knee = picked.knee == null ? null : blend(prev.knee, picked.knee, keep);
  const kneesDown = kind === "pushup" && knee != null && knee < 140;
  const { cues, fault } = liveCues(kind, bend, trunk, line, kneesDown);
  const stepped = step(
    kind,
    { ...prev, bend, trunk, line, knee, side: picked.side, lostMs: 0 },
    bend,
    fault,
  );

  return {
    report: {
      status: "ready",
      phase: stepped.phase,
      reps: stepped.reps,
      cleanReps: stepped.cleanReps,
      cues,
      missedDepth: stepped.missed && stepped.phase === "open",
      overlay,
    },
    state: stepped,
  };
}

type Metrics = {
  side: Side | null;
  bend: number;
  trunk: number | null;
  line: number | null;
  knee: number | null;
  span: number;
};

function step(kind: FormCheck, state: CheckerState, bend: number, frameFault: CueId | null): CheckerState {
  const { fold, open } = TOP[kind];
  let phase = state.phase;
  let reps = state.reps;
  let cleanReps = state.cleanReps;
  let minBend = state.minBend;
  let fault = state.fault;
  let missed = state.missed;

  if (phase === "open") {
    minBend = bend;
    fault = null;
    if (bend < fold) {
      phase = "folding";
      missed = false;
    }
  }
  if (phase !== "open") {
    minBend = Math.min(minBend, bend);
    if (frameFault && !fault) fault = frameFault;
    /* A slow camera can jump from the top to the bottom in one frame, so each frame may pass more than one phase. */
    if (phase === "folding") {
      if (bend <= BOTTOM) phase = "bottom";
      else if (bend >= open) {
        phase = "open";
        missed = minBend > BOTTOM;
        fault = null;
        minBend = 180;
      }
    } else if (phase === "opening" && bend <= BOTTOM) phase = "bottom";
    else if (phase === "bottom" && bend >= RISE) phase = "opening";
    if (phase === "opening" && bend >= open) {
      reps += 1;
      if (!fault && minBend <= 110) cleanReps += 1;
      phase = "open";
      fault = null;
      missed = false;
      minBend = 180;
    }
  }

  return { ...state, phase, reps, cleanReps, minBend, fault, missed, bend };
}

function liveCues(
  kind: FormCheck,
  bend: number,
  trunk: number | null,
  line: number | null,
  kneesDown: boolean,
): { cues: LiveCue[]; fault: CueId | null } {
  const moving = bend < 150;
  const depthOk: boolean | null = bend <= 110 ? true : moving ? false : null;
  const cues: LiveCue[] = [{ id: "depth", ok: depthOk }];
  let fault: CueId | null = null;

  if (kind === "pushup") {
    if (kneesDown) {
      cues.push({ id: "knees_down", ok: false }, { id: "hip_sag", ok: null }, { id: "hip_pike", ok: null });
      fault = "knees_down";
      return { cues, fault };
    }
    const sag = line != null && line > 0.12;
    const pike = line != null && line < -0.12;
    cues.push({ id: "knees_down", ok: true });
    cues.push({ id: "hip_sag", ok: line == null ? null : sag ? false : true });
    cues.push({ id: "hip_pike", ok: line == null ? null : pike ? false : true });
    if (sag) fault = "hip_sag";
    else if (pike) fault = "hip_pike";
    return { cues, fault };
  }

  const limit = kind === "lunge" ? 32 : 55;
  const trunkOk: boolean | null = trunk == null || !moving ? null : trunk > limit ? false : true;
  cues.push({ id: "trunk", ok: trunkOk });
  if (trunkOk === false) fault = "trunk";
  return { cues, fault };
}

function pickSide(kind: FormCheck, landmarks: Landmark[], prev: Side | null, aspect: number): Metrics | null {
  const wanted = kind === "pushup"
    ? (side: Side) => [sideOf(side).shoulder, sideOf(side).elbow, sideOf(side).wrist, sideOf(side).hip, sideOf(side).ankle]
    : (side: Side) => [sideOf(side).shoulder, sideOf(side).hip, sideOf(side).knee, sideOf(side).ankle];
  const side = chooseSide(landmarks, wanted, prev);
  if (!side) return null;
  const joint = sideOf(side);
  const real = (index: number) => widen(landmarks[index], aspect);
  const shoulder = real(joint.shoulder);
  const hip = real(joint.hip);
  const ankle = real(joint.ankle);
  const points = wanted(side).map((index) => landmarks[index]);
  if (kind === "pushup") {
    const elbow = real(joint.elbow);
    const wrist = real(joint.wrist);
    return {
      side,
      bend: jointAngle(shoulder, elbow, wrist),
      trunk: null,
      line: lineOffset(shoulder, hip, ankle),
      knee: usable(landmarks[joint.knee]) ? jointAngle(hip, real(joint.knee), ankle) : null,
      span: spanOf(points),
    };
  }
  return {
    side,
    bend: jointAngle(hip, real(joint.knee), ankle),
    trunk: leanFromVertical(hip, shoulder),
    line: null,
    knee: null,
    span: spanOf(points),
  };
}

function pickLunge(landmarks: Landmark[], aspect: number): Metrics | null {
  const shoulder = better(landmarks, 11, 12);
  const hip = better(landmarks, 23, 24);
  const leftKnee = landmarks[25];
  const rightKnee = landmarks[26];
  const leftAnkle = landmarks[27];
  const rightAnkle = landmarks[28];
  if (!shoulder || !hip || !usable(leftKnee) || !usable(rightKnee) || !usable(leftAnkle) || !usable(rightAnkle)) return null;
  const leftHip = usable(landmarks[23]) ? landmarks[23] : hip;
  const rightHip = usable(landmarks[24]) ? landmarks[24] : hip;
  const angle = (a: Landmark, b: Landmark, c: Landmark) => jointAngle(widen(a, aspect), widen(b, aspect), widen(c, aspect));
  const leftBend = angle(leftHip, leftKnee, leftAnkle);
  const rightBend = angle(rightHip, rightKnee, rightAnkle);
  return {
    side: null,
    bend: Math.min(leftBend, rightBend),
    trunk: leanFromVertical(widen(hip, aspect), widen(shoulder, aspect)),
    line: null,
    knee: null,
    span: spanOf([shoulder, hip, leftKnee, rightKnee, leftAnkle, rightAnkle]),
  };
}

function chooseSide(landmarks: Landmark[], indexes: (side: Side) => number[], prev: Side | null): Side | null {
  const left = chainScore(landmarks, indexes("left"));
  const right = chainScore(landmarks, indexes("right"));
  if (prev === "left" && left >= 0 && right < left + 0.2) return "left";
  if (prev === "right" && right >= 0 && left < right + 0.2) return "right";
  if (left < 0 && right < 0) return null;
  return left >= right ? "left" : "right";
}

function chainScore(landmarks: Landmark[], indexes: number[]): number {
  let total = 0;
  for (const index of indexes) {
    const point = landmarks[index];
    if (!usable(point)) return -1;
    total += point.visibility ?? 0;
  }
  return total / indexes.length;
}

function isFront(landmarks: Landmark[], aspect: number): boolean {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  if (!usable(leftShoulder) || !usable(rightShoulder)) return false;
  const hip = better(landmarks, 23, 24);
  if (!hip) return false;
  const left = widen(leftShoulder, aspect);
  const right = widen(rightShoulder, aspect);
  const torso = dist(mid(left, right), widen(hip, aspect));
  if (torso < 1e-3) return false;
  return dist(left, right) / torso > FRONT_RATIO;
}

function hasPose(landmarks: Landmark[]): boolean {
  if (landmarks.length < 33) return false;
  return landmarks.some((point) => usable(point));
}

function overlayOf(landmarks: Landmark[]): Overlay {
  const lines: [Point, Point][] = [];
  const dots: Point[] = [];
  const seen = new Set<number>();
  for (const [a, b] of EDGES) {
    const pa = landmarks[a];
    const pb = landmarks[b];
    if (!usable(pa) || !usable(pb)) continue;
    lines.push([{ x: pa.x, y: pa.y }, { x: pb.x, y: pb.y }]);
    if (!seen.has(a)) {
      dots.push({ x: pa.x, y: pa.y });
      seen.add(a);
    }
    if (!seen.has(b)) {
      dots.push({ x: pb.x, y: pb.y });
      seen.add(b);
    }
  }
  return { lines, dots };
}

/** A short blink keeps the rep in progress. A longer gap drops it, and keeps the reps already counted. */
function lose(state: CheckerState, elapsed: number): CheckerState {
  const lostMs = state.lostMs + elapsed;
  if (lostMs <= GAP_MS) return { ...state, lostMs };
  return {
    ...state,
    phase: "open",
    bend: null,
    trunk: null,
    line: null,
    knee: null,
    minBend: 180,
    fault: null,
  };
}

function leanFromVertical(hip: Landmark, shoulder: Landmark): number {
  const dx = shoulder.x - hip.x;
  const dy = shoulder.y - hip.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  const cos = Math.min(1, Math.max(-1, -dy / len));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** Signed fraction of body length. Positive means the hip is below the shoulder-ankle line (sag), whichever way the person faces. */
function lineOffset(shoulder: Landmark, hip: Landmark, ankle: Landmark): number {
  const sx = ankle.x - shoulder.x;
  const sy = ankle.y - shoulder.y;
  const len = Math.hypot(sx, sy);
  if (len < 1e-6) return 0;
  const cross = sx * (hip.y - shoulder.y) - sy * (hip.x - shoulder.x);
  return (Math.sign(sx) * cross) / (len * len);
}

function blend(prev: number | null, next: number, keep: number): number {
  return prev == null ? next : prev * keep + next * (1 - keep);
}

function widen(point: Landmark, aspect: number): Landmark {
  return { ...point, x: point.x * aspect };
}

function usable(point: Landmark | undefined): point is Landmark {
  if (!point) return false;
  if ((point.visibility ?? 0) < 0.5) return false;
  return point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

function better(landmarks: Landmark[], a: number, b: number): Landmark | null {
  const pa = landmarks[a];
  const pb = landmarks[b];
  const aOk = usable(pa);
  const bOk = usable(pb);
  if (aOk && bOk) return (pa.visibility ?? 0) >= (pb.visibility ?? 0) ? pa : pb;
  if (aOk) return pa;
  if (bOk) return pb;
  return null;
}

function sideOf(side: Side) {
  return side === "left" ? LEFT : RIGHT;
}

function spanOf(points: Landmark[]): number {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mid(a: Landmark, b: Landmark): Landmark {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, visibility: 1 };
}
