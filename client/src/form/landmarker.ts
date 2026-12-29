import type { PoseLandmarker } from "@mediapipe/tasks-vision";

let pending: Promise<PoseLandmarker> | null = null;

const MODEL = "/models/pose_landmarker_lite.task";
const LOCAL_WASM = "/mediapipe";
const CDN_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";

/** Loads the lite pose model in the browser. Frames are not sent anywhere. */
export function loadLandmarker(): Promise<PoseLandmarker> {
  if (!pending) {
    pending = (async () => {
      try {
        return await create(LOCAL_WASM);
      } catch {
        return await create(CDN_WASM);
      }
    })().catch((error: unknown) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}

async function create(wasmPath: string): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(wasmPath);
  const options = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: "VIDEO" as const,
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  try {
    return await PoseLandmarker.createFromOptions(files, options("GPU"));
  } catch {
    return await PoseLandmarker.createFromOptions(files, options("CPU"));
  }
}
