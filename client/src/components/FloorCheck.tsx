import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { emptyChecker, evaluate, type CheckerState, type FrameReport, type Overlay } from "@shared/formcheck";
import type { FormCheck } from "@shared/types";
import { loadLandmarker } from "../form/landmarker";
import { btn } from "./ui";

type CameraError = "denied" | "missing" | "failed";

let activeStop: (() => void) | null = null;

export function FloorCheck({ kind, onApply }: { kind: FormCheck; onApply: (reps: number) => void }) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const stateRef = useRef<CheckerState>(emptyChecker());
  const reportRef = useRef<FrameReport | null>(null);
  const kindRef = useRef(kind);
  const gen = useRef(0);
  const stopRef = useRef<() => void>(() => {});
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CameraError | null>(null);
  const [report, setReport] = useState<FrameReport | null>(null);

  kindRef.current = kind;

  useEffect(() => {
    stateRef.current = emptyChecker();
    reportRef.current = null;
    setReport(null);
  }, [kind]);

  useEffect(() => {
    let disposed = false;
    function stopThis() {
      gen.current += 1;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      const canvas = canvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      if (!disposed) {
        setLive(false);
        setBusy(false);
      }
      if (activeStop === stopThis) activeStop = null;
    }
    stopRef.current = stopThis;
    const onHide = () => {
      if (document.hidden) stopThis();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onHide);
      stopThis();
    };
  }, []);

  async function start() {
    if (activeStop && activeStop !== stopRef.current) activeStop();
    stopRef.current();
    const token = ++gen.current;
    activeStop = stopRef.current;
    setBusy(true);
    setError(null);
    stateRef.current = emptyChecker();
    reportRef.current = null;
    setReport(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("missing");
        setBusy(false);
        return;
      }
      const [stream, landmarker] = await Promise.all([openCamera(), loadLandmarker()]);
      if (token !== gen.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      if (token !== gen.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mirror = stream.getVideoTracks()[0]?.getSettings().facingMode === "user";
      setLive(true);
      setBusy(false);
      let lastTime = -1;
      let lastUi = 0;
      let lastTs = 0;
      const loop = () => {
        if (token !== gen.current) return;
        rafRef.current = requestAnimationFrame(loop);
        const current = videoRef.current;
        const canvas = canvasRef.current;
        if (!current || !canvas || current.readyState < 2) return;
        if (current.currentTime === lastTime) return;
        lastTime = current.currentTime;
        const now = performance.now();
        const timestamp = Math.max(now, lastTs + 1);
        const elapsedMs = lastTs ? timestamp - lastTs : undefined;
        lastTs = timestamp;
        let landmarks: { x: number; y: number; visibility?: number }[] = [];
        try {
          const found = landmarker.detectForVideo(current, timestamp);
          landmarks = (found.landmarks[0] ?? []).map((point) => ({
            x: point.x,
            y: point.y,
            visibility: point.visibility,
          }));
        } catch {
          setError("failed");
          stopRef.current();
          return;
        }
        const next = evaluate(kindRef.current, landmarks, stateRef.current, { elapsedMs, aspect: current.videoWidth / current.videoHeight });
        stateRef.current = next.state;
        reportRef.current = next.report;
        paint(canvas, current, next.report.overlay, mirror);
        if (now - lastUi > 80) {
          lastUi = now;
          setReport(next.report);
        }
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (cause) {
      if (token !== gen.current) return;
      const name = cause instanceof DOMException ? cause.name : "";
      setError(name === "NotAllowedError" || name === "PermissionDeniedError" ? "denied" : name === "NotFoundError" ? "missing" : "failed");
      setLive(false);
      setBusy(false);
    }
  }

  const message = speak(report, kind, t);
  const reps = report?.reps ?? 0;

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] bg-[#1b2943]">
        <canvas ref={canvasRef} className={live ? "h-full w-full object-contain" : "hidden"} />
        {/* Off-screen so the browser keeps decoding. The canvas is the only picture, and it is never saved. */}
        <video ref={videoRef} playsInline muted className="pointer-events-none fixed top-0 left-0 h-[360px] w-[640px] -translate-x-full opacity-0" />
        {live ? (
          <div className="pointer-events-none absolute top-4 left-5 flex items-end gap-3 text-white [text-shadow:0_2px_12px_rgb(0_0_0/0.6)]">
            <span className="figure-number text-[8.5rem]">{reps}</span>
            <span className="pb-2 text-lg leading-tight font-semibold">{t("train.floor.reps")}<br />{t("train.floor.clean")}: {report?.cleanReps ?? 0}</span>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-end gap-3 p-6 text-white">
            <p className="text-lg">{t("train.floor.body")}</p>
            <p className="text-night-muted">{t("train.floor.laptop")}</p>
          </div>
        )}
        {live && report?.status === "ready" ? (
          <ul className="absolute right-4 bottom-4 flex flex-wrap justify-end gap-2">
            {report.cues.map((cue) => (
              <li key={cue.id} className={`rounded-full px-3 py-1.5 text-sm font-bold ${cue.ok === false ? "bg-work text-on-work" : cue.ok ? "bg-rest text-white" : "bg-night text-night-muted"}`}>
                {t(`train.floor.cueShort.${kind}.${cue.id}`)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="pt-4">
        {live ? <p className="display min-h-14 text-[1.625rem]" aria-live="polite">{message}</p> : null}
        {error ? <p role="alert" className="mb-3 font-semibold text-soft">{t(`train.floor.${error}`)}</p> : null}
        {live ? (
          <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => stopRef.current()} className="min-h-15 rounded-[20px] border-2 border-white px-5 text-lg font-bold">{t("train.floor.stop")}</button>
            <button type="button" disabled={reps === 0} onClick={() => onApply(reportRef.current?.reps ?? reps)} className={btn.work}>
              {t("train.floor.apply", { count: reportRef.current?.reps ?? reps })}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => void start()} disabled={busy} className={`${btn.work} w-full`}>
            {busy ? t("train.floor.starting") : t("train.floor.start")}
          </button>
        )}
        <p className="mt-3 text-sm text-night-muted">{t("train.floor.limit")}</p>
      </div>
    </div>
  );
}

function speak(
  report: FrameReport | null,
  kind: FormCheck,
  t: (key: string) => string,
): string {
  if (!report || report.status !== "ready") return t(`train.floor.status.${report?.status ?? "no_pose"}`);
  const fault = report.cues.find((cue) => cue.id !== "depth" && cue.ok === false);
  if (fault) return t(`train.floor.cue.${kind}.${fault.id}`);
  const depth = report.cues.find((cue) => cue.id === "depth");
  if (report.missedDepth || depth?.ok === false) return t(`train.floor.cue.${kind}.depth`);
  return t(`train.floor.phase.${kind}.${report.phase}`);
}

function paint(canvas: HTMLCanvasElement, video: HTMLVideoElement, overlay: Overlay, mirror: boolean) {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, width, height);
  ctx.lineWidth = Math.max(3, width / 180);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ff6a2e";
  ctx.lineCap = "round";
  for (const [a, b] of overlay.lines) {
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }
  const radius = Math.max(4, width / 120);
  for (const dot of overlay.dots) {
    ctx.beginPath();
    ctx.arc(dot.x * width, dot.y * height, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

async function openCamera(): Promise<MediaStream> {
  const attempts: MediaStreamConstraints[] = [
    { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 960 }, height: { ideal: 540 } } },
    { audio: false, video: true },
  ];
  let last: unknown;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      last = error;
      if (error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError")) throw error;
    }
  }
  throw last instanceof Error ? last : new Error("camera");
}
