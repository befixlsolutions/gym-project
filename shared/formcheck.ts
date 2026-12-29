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

const FOLD = 145;
const BOTTOM = 105;
const RISE = 125;
const OPEN = 155;
const HOLD = 0.65;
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
  options?: { smooth?: boolean },
): { report: FrameReport; state: CheckerState } {
  const smooth = options?.smooth !== false;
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
    return { report: { ...idle, status: "no_pose" }, state: resetAttempt(prev) };
  }
  if (isFront(landmarks)) {
    return { report: { ...idle, status: "turn_side" }, state: resetAttempt(prev) };
  }

  const picked = kind === "lunge" ? pickLunge(landmarks) : pickSide(kind, landmarks, prev.side);
  if (!picked) {
    return { report: { ...idle, status: "out_of_frame" }, state: resetAttempt(prev) };
  }
  if (picked.span < MIN_SPAN) {
    return { report: { ...idle, status: "too_far" }, state: { ...resetAttempt(prev), side: picked.side } };
  }

  const bend = blend(prev.bend, picked.bend, smooth);
  const trunk = picked.trunk == null ? null : blend(prev.trunk, picked.trunk, smooth);
  const line = picked.line == null ? null : blend(prev.line, picked.line, smooth);
  const knee = picked.knee == null ? null : blend(prev.knee, picked.knee, smooth);
  const kneesDown = kind === "pushup" && knee != null && knee < 140;
  const { cues, fault } = liveCues(kind, bend, trunk, line, kneesDown);
  const stepped = step(
    { ...prev, bend, trunk, line, knee, side: picked.side },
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

function step(state: CheckerState, bend: number, frameFault: CueId | null): CheckerState {
  let phase = state.phase;
  let reps = state.reps;
  let cleanReps = state.cleanReps;
  let minBend = state.minBend;
  let fault = state.fault;
  let missed = state.missed;

  if (phase === "open") {
    minBend = bend;
    fault = null;
    if (bend < FOLD) {
      phase = "folding";
      missed = false;
      if (frameFault) fault = frameFault;
    }
  } else {
    minBend = Math.min(minBend, bend);
    if (frameFault && !fault) fault = frameFault;
    if (phase === "folding") {
      if (bend <= BOTTOM) phase = "bottom";
      else if (bend >= OPEN) {
        phase = "open";
        missed = minBend > BOTTOM;
        fault = null;
        minBend = 180;
      }
    } else if (phase === "bottom") {
      if (bend >= RISE) phase = "opening";
    } else if (phase === "opening") {
      if (bend <= BOTTOM) phase = "bottom";
      else if (bend >= OPEN) {
        reps += 1;
        if (!fault && minBend <= 110) cleanReps += 1;
        phase = "open";
        fault = null;
        missed = false;
        minBend = 180;
      }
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

function pickSide(kind: FormCheck, landmarks: Landmark[], prev: Side | null): Metrics | null {
  const wanted = kind === "pushup"
    ? (side: Side) => [sideOf(side).shoulder, sideOf(side).elbow, sideOf(side).wrist, sideOf(side).hip, sideOf(side).ankle]
    : (side: Side) => [sideOf(side).shoulder, sideOf(side).hip, sideOf(side).knee, sideOf(side).ankle];
  const side = chooseSide(landmarks, wanted, prev);
  if (!side) return null;
  const joint = sideOf(side);
  const shoulder = landmarks[joint.shoulder];
  const hip = landmarks[joint.hip];
  const ankle = landmarks[joint.ankle];
  const points = wanted(side).map((index) => landmarks[index]);
  if (kind === "pushup") {
    const elbow = landmarks[joint.elbow];
    const wrist = landmarks[joint.wrist];
    const knee = landmarks[joint.knee];
    return {
      side,
      bend: jointAngle(shoulder, elbow, wrist),
      trunk: null,
      line: lineOffset(shoulder, hip, ankle),
      knee: usable(knee) ? jointAngle(hip, knee, ankle) : null,
      span: spanOf(points),
    };
  }
  const knee = landmarks[joint.knee];
  return {
    side,
    bend: jointAngle(hip, knee, ankle),
    trunk: leanFromVertical(hip, shoulder),
    line: null,
    knee: null,
    span: spanOf(points),
  };
}

function pickLunge(landmarks: Landmark[]): Metrics | null {
  const shoulder = better(landmarks, 11, 12);
  const hip = better(landmarks, 23, 24);
  const leftKnee = landmarks[25];
  const rightKnee = landmarks[26];
  const leftAnkle = landmarks[27];
  const rightAnkle = landmarks[28];
  if (!shoulder || !hip || !usable(leftKnee) || !usable(rightKnee) || !usable(leftAnkle) || !usable(rightAnkle)) return null;
  const leftHip = usable(landmarks[23]) ? landmarks[23] : hip;
  const rightHip = usable(landmarks[24]) ? landmarks[24] : hip;
  const leftBend = jointAngle(leftHip, leftKnee, leftAnkle);
  const rightBend = jointAngle(rightHip, rightKnee, rightAnkle);
  return {
    side: null,
    bend: Math.min(leftBend, rightBend),
    trunk: leanFromVertical(hip, shoulder),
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

function isFront(landmarks: Landmark[]): boolean {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  if (!usable(leftShoulder) || !usable(rightShoulder)) return false;
  const hip = better(landmarks, 23, 24);
  if (!hip) return false;
  const shoulder = mid(leftShoulder, rightShoulder);
  const torso = dist(shoulder, hip);
  if (torso < 1e-3) return false;
  return dist(leftShoulder, rightShoulder) / torso > FRONT_RATIO;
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

function resetAttempt(state: CheckerState): CheckerState {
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

/** Signed fraction of body length. Positive means the hip is below the shoulder-ankle line (sag). */
function lineOffset(shoulder: Landmark, hip: Landmark, ankle: Landmark): number {
  const sx = ankle.x - shoulder.x;
  const sy = ankle.y - shoulder.y;
  const len = Math.hypot(sx, sy);
  if (len < 1e-6) return 0;
  const cross = sx * (hip.y - shoulder.y) - sy * (hip.x - shoulder.x);
  return cross / (len * len);
}

function blend(prev: number | null, next: number, smooth: boolean): number {
  if (!smooth || prev == null) return next;
  return prev * HOLD + next * (1 - HOLD);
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
