import { statSync } from "node:fs";
import { emptyChecker, evaluate, jointAngle, type Landmark } from "../shared/formcheck.js";
import type { FormCheck } from "../shared/types.js";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function near(actual: number, expected: number, label: string) {
  assert(Math.abs(actual - expected) < 0.2, `${label}: expected ${expected}, got ${actual}`);
}

near(jointAngle({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }), 90, "right angle");
near(jointAngle({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }), 180, "straight angle");

function blank(): Landmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
}

function put(landmarks: Landmark[], index: number, x: number, y: number, visibility = 0.95) {
  landmarks[index] = { x, y, visibility };
}

/** Side-view squat. Knee angle is the interior angle at the knee. Trunk lean is degrees from upright. */
function squat(kneeDeg: number, trunkDeg = 0): Landmark[] {
  const landmarks = blank();
  const ankle = { x: 0.55, y: 0.88 };
  const knee = { x: 0.55, y: 0.66 };
  const rad = (kneeDeg * Math.PI) / 180;
  const towardHip = { x: -Math.sin(rad), y: Math.cos(rad) };
  const hip = { x: knee.x + towardHip.x * 0.22, y: knee.y + towardHip.y * 0.22 };
  const lean = (trunkDeg * Math.PI) / 180;
  const shoulder = { x: hip.x + Math.sin(lean) * 0.24, y: hip.y - Math.cos(lean) * 0.24 };
  put(landmarks, 11, shoulder.x, shoulder.y);
  put(landmarks, 12, shoulder.x + 0.02, shoulder.y, 0.2);
  put(landmarks, 23, hip.x, hip.y);
  put(landmarks, 25, knee.x, knee.y);
  put(landmarks, 27, ankle.x, ankle.y);
  return landmarks;
}

function pushup(elbow: "straight" | "bent", shape: "line" | "sag" | "pike" | "knees"): Landmark[] {
  const landmarks = blank();
  const shoulder = { x: 0.3, y: 0.5 };
  const wrist = { x: 0.3, y: 0.8 };
  const elbowPt = elbow === "straight" ? { x: 0.3, y: 0.65 } : { x: 0.45, y: 0.65 };
  const hipY = shape === "sag" ? 0.66 : shape === "pike" ? 0.34 : 0.5;
  const hip = { x: 0.55, y: hipY };
  const ankle = shape === "knees" ? { x: 0.82, y: 0.66 } : { x: 0.8, y: 0.5 };
  const knee = shape === "knees"
    ? { x: 0.62, y: 0.66 }
    : { x: (hip.x + ankle.x) / 2, y: (hip.y + ankle.y) / 2 };
  put(landmarks, 11, shoulder.x, shoulder.y);
  put(landmarks, 13, elbowPt.x, elbowPt.y);
  put(landmarks, 15, wrist.x, wrist.y);
  put(landmarks, 23, hip.x, hip.y);
  put(landmarks, 25, knee.x, knee.y);
  put(landmarks, 27, ankle.x, ankle.y);
  put(landmarks, 12, shoulder.x + 0.02, shoulder.y, 0.2);
  return landmarks;
}

function lunge(frontKnee: number, trunkDeg: number): Landmark[] {
  const landmarks = squat(frontKnee, trunkDeg);
  const shoulder = landmarks[11];
  const hip = landmarks[23];
  put(landmarks, 12, shoulder.x + 0.025, shoulder.y + 0.01, 0.72);
  const rearHip = { x: hip.x + 0.02, y: hip.y + 0.01 };
  put(landmarks, 24, rearHip.x, rearHip.y, 0.72);
  put(landmarks, 26, rearHip.x, Math.min(rearHip.y + 0.16, 0.78), 0.72);
  put(landmarks, 28, rearHip.x + 0.04, 0.9, 0.72);
  return landmarks;
}

function feed(kind: FormCheck, frames: Landmark[][], smooth = false) {
  let state = emptyChecker();
  const reports = frames.map((frame) => {
    const next = evaluate(kind, frame, state, { smooth });
    state = next.state;
    return next.report;
  });
  return { reports, state };
}

const squatRep = feed("squat", [squat(180), squat(125), squat(90), squat(180), squat(180)]);
assert(squatRep.reports[1].phase === "folding", "second squat frame is the descent");
assert(squatRep.reports[2].phase === "bottom", "third squat frame is the bottom");
assert(squatRep.reports[4].reps === 1, "a full squat counts one rep");
assert(squatRep.reports[4].cleanReps === 1, "an upright squat is in range");
assert(squatRep.reports[4].status === "ready", "side view is accepted");

const leaned = feed("squat", [squat(180), squat(90, 60), squat(90, 60), squat(180), squat(180)]);
assert(leaned.reports[4].reps === 1, "a folded torso still finishes a rep");
assert(leaned.reports[4].cleanReps === 0, "a folded torso is not in range");
assert(leaned.reports[2].cues.some((cue) => cue.id === "trunk" && cue.ok === false), "torso fold is the cue");

const shallow = feed("squat", [squat(180), squat(130), squat(180)]);
assert(shallow.reports[2].reps === 0, "a shallow squat does not count");
assert(shallow.reports[2].missedDepth, "a shallow squat says the depth was missed");

const none = evaluate("squat", [], emptyChecker(), { smooth: false });
assert(none.report.status === "no_pose", "empty frame is no pose");
assert(none.report.reps === 0, "empty frame does not score");

const hidden = squat(90);
hidden[27] = { x: 0.55, y: 0.88, visibility: 0.1 };
const cropped = evaluate("squat", hidden, emptyChecker(), { smooth: false });
assert(cropped.report.status === "out_of_frame", "a hidden ankle is out of frame");

const front = blank();
put(front, 11, 0.3, 0.3);
put(front, 12, 0.7, 0.3);
put(front, 23, 0.4, 0.55);
put(front, 24, 0.6, 0.55);
put(front, 25, 0.42, 0.75);
put(front, 27, 0.4, 0.9);
const facing = evaluate("squat", front, emptyChecker(), { smooth: false });
assert(facing.report.status === "turn_side", "a front view asks for a side view");
assert(facing.report.reps === 0, "a front view does not score");

const tiny = squat(180).map((point, index) => (
  index === 11 || index === 23 || index === 25 || index === 27
    ? { x: 0.5 + (point.x - 0.55) * 0.15, y: 0.5 + (point.y - 0.7) * 0.15, visibility: point.visibility }
    : point
));
const far = evaluate("squat", tiny, emptyChecker(), { smooth: false });
assert(far.report.status === "too_far", "a tiny body asks the person to step closer");

const pushRep = feed("pushup", [pushup("straight", "line"), pushup("bent", "line"), pushup("bent", "line"), pushup("straight", "line"), pushup("straight", "line")]);
assert(pushRep.reports[4].reps === 1 && pushRep.reports[4].cleanReps === 1, "a straight push-up counts in range");

const sag = feed("pushup", [pushup("straight", "line"), pushup("bent", "sag"), pushup("bent", "sag"), pushup("straight", "line"), pushup("straight", "line")]);
assert(sag.reports[4].reps === 1 && sag.reports[4].cleanReps === 0, "hip sag counts but is not in range");
assert(sag.reports[2].cues.some((cue) => cue.id === "hip_sag" && cue.ok === false), "hip sag is the cue");

const pike = evaluate("pushup", pushup("bent", "pike"), emptyChecker(), { smooth: false });
assert(pike.report.cues.some((cue) => cue.id === "hip_pike" && cue.ok === false), "a pike is the cue");

const knees = evaluate("pushup", pushup("bent", "knees"), emptyChecker(), { smooth: false });
assert(knees.report.cues.some((cue) => cue.id === "knees_down" && cue.ok === false), "bent knees are not a full push-up");

const lungeRep = feed("lunge", [lunge(180, 0), lunge(90, 0), lunge(90, 0), lunge(180, 0), lunge(180, 0)]);
assert(lungeRep.reports[4].reps === 1 && lungeRep.reports[4].cleanReps === 1, "a tall lunge counts in range");

const leanLunge = feed("lunge", [lunge(180, 0), lunge(90, 40), lunge(90, 40), lunge(180, 0), lunge(180, 0)]);
assert(leanLunge.reports[4].reps === 1 && leanLunge.reports[4].cleanReps === 0, "a leaning lunge is not in range");

const counted = feed("squat", [squat(180), squat(90), squat(90), squat(180), squat(180)]);
const dropped = evaluate("squat", [], counted.state, { smooth: false });
assert(dropped.report.reps === 1, "leaving the frame keeps reps already counted");
assert(dropped.state.phase === "open", "leaving the frame does not finish the next rep");

const spike = feed("squat", [squat(180), squat(180), squat(90), squat(180), squat(180)], true);
assert(spike.reports.at(-1)?.reps === 0, "one jitter frame does not count a rep");

const held = feed("squat", [
  squat(180),
  ...Array.from({ length: 12 }, () => squat(90)),
  ...Array.from({ length: 12 }, () => squat(180)),
], true);
assert(held.reports.at(-1)?.reps === 1, "a held bottom still counts when the angle is smoothed");

/* A slow phone may only catch the top and the bottom. */
const slow = feed("squat", [squat(180), squat(90), squat(180), squat(90), squat(180)]);
assert(slow.state.reps === 2 && slow.state.cleanReps === 2, "one frame at each end is enough");

/* Smoothing follows the clock, not the frame count. */
function timed(elapsedMs: number) {
  let state = emptyChecker();
  for (let time = 0; time <= 9000; time += elapsedMs) {
    const knee = 130 + 45 * Math.cos((time / 3000) * 2 * Math.PI);
    state = evaluate("squat", squat(knee), state, { elapsedMs }).state;
  }
  return state.reps;
}
for (const elapsedMs of [33, 50, 100, 200, 300]) assert(timed(elapsedMs) === 3, `three squats at ${Math.round(1000 / elapsedMs)} frames a second, got ${timed(elapsedMs)}`);

/* The same body must give the same answer in a wide and a tall picture. */
function framed(landmarks: Landmark[], aspect: number): Landmark[] {
  return landmarks.map((point) => ({ ...point, x: 0.5 + (point.x - 0.5) / aspect }));
}
for (const aspect of [9 / 16, 1, 16 / 9]) {
  const half = evaluate("squat", framed(squat(120), aspect), emptyChecker(), { smooth: false, aspect });
  near(half.state.bend ?? 0, 120, `knee angle at ${aspect.toFixed(2)}`);
}

/* Sag stays sag when the person faces the other way. */
const mirrored = pushup("bent", "sag").map((point) => ({ ...point, x: 1 - point.x }));
const other = evaluate("pushup", mirrored, emptyChecker(), { smooth: false });
assert(other.report.cues.some((cue) => cue.id === "hip_sag" && cue.ok === false), "hip sag is the cue facing right too");
assert(!other.report.cues.some((cue) => cue.id === "hip_pike" && cue.ok === false), "a mirrored sag is not a pike");

/* A blink does not cost a rep. Walking away does. */
const blink = feed("squat", [squat(180), squat(90), [], [], squat(180), squat(180)]);
assert(blink.state.reps === 1, "two lost frames keep the rep");
const gone = feed("squat", [squat(180), squat(90), ...Array.from({ length: 12 }, () => []), squat(180), squat(180)]);
assert(gone.state.reps === 0, "a long gap drops the rep in progress");

/* Few people lock out between lunges. */
const soft = feed("lunge", [lunge(150, 0), lunge(90, 0), lunge(150, 0), lunge(90, 0), lunge(150, 0)]);
assert(soft.state.reps === 2, "a soft top still counts a lunge");

const model = statSync(new URL("../client/public/models/pose_landmarker_lite.task", import.meta.url));
assert(model.size > 1_000_000, "the pose model file is missing");
const wasm = statSync(new URL("../client/public/mediapipe/vision_wasm_internal.wasm", import.meta.url));
assert(wasm.size > 100_000, "the pose wasm runtime is missing");

console.log("form check ok");
