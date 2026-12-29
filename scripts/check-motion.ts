import { exercises } from "../shared/exercises.js";
import { BONE, POSES, draw, viewBox } from "../client/src/motion/rig.js";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/* Arms swing toward the viewer here, so their drawn length is meant to shrink. */
const foreshortened = new Set(["rear-delt-fly"]);

for (const exercise of exercises) {
  const pose = POSES[exercise.slug];
  assert(pose, `${exercise.slug} has no motion`);
  const count = draw(exercise.slug, 0, { tone: "light", main: exercise.muscle, helpers: exercise.secondary, joints: false }).length;
  for (let step = 0; step <= 20; step += 1) {
    const p = step / 20;
    const o = pose(p);
    if (o.view === "side") {
      assert(Math.abs(gap(o.sh, o.hp) - BONE.torso) < 1, `${exercise.slug} torso stretches at ${p}`);
      assert(Math.abs(gap(o.hp, o.kn) - BONE.thigh) < 1.5, `${exercise.slug} thigh is ${gap(o.hp, o.kn).toFixed(1)} at ${p}`);
      assert(Math.abs(gap(o.kn, o.an) - BONE.shin) < 5, `${exercise.slug} shin is ${gap(o.kn, o.an).toFixed(1)} at ${p}`);
      if (!foreshortened.has(exercise.slug)) {
        assert(Math.abs(gap(o.sh, o.el) - BONE.upper) < 1.5, `${exercise.slug} upper arm is ${gap(o.sh, o.el).toFixed(1)} at ${p}`);
        assert(Math.abs(gap(o.el, o.w) - BONE.fore) < 5, `${exercise.slug} forearm is ${gap(o.el, o.w).toFixed(1)} at ${p}`);
      }
    }
    assert(Math.max(o.an.y, o.fan.y, o.w.y, o.kn.y) <= 344, `${exercise.slug} sinks through the floor at ${p}`);
    for (const joints of [false, true]) {
      const parts = draw(exercise.slug, p, { tone: "dark", main: exercise.muscle, helpers: exercise.secondary, joints });
      assert(parts.every((part) => !part.d.includes("NaN")), `${exercise.slug} draws NaN at ${p}`);
      if (!joints) assert(parts.length === count, `${exercise.slug} changes part count at ${p}`);
    }
  }
  assert(viewBox(exercise.slug).split(" ").every((value) => Number.isFinite(Number(value))), `${exercise.slug} has a broken frame`);
}
assert(Object.keys(POSES).length === exercises.length, "every pose belongs to an exercise");

/* Hands and feet that are planted must stay planted. */
for (const slug of ["push-up", "diamond-push-up", "pike-push-up"]) assert(gap(POSES[slug](0).w, POSES[slug](1).w) < 0.01, `${slug} hands slide`);
for (const slug of ["goblet-squat", "romanian-deadlift", "hip-thrust", "walking-lunge"]) assert(gap(POSES[slug](0).an, POSES[slug](1).an) < 0.01, `${slug} feet slide`);

console.log(`motion checks passed for ${exercises.length} exercises`);
