import { useEffect } from "react";

let audio: AudioContext | null = null;

/** Browsers only allow sound after a tap, so the Log button opens the audio channel. */
export function readySound() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {
    audio = null;
  }
}

/** Two short tones and a buzz when the rest is over. */
export function alertRestOver() {
  navigator.vibrate?.([180, 90, 180]);
  if (!audio || audio.state !== "running") return;
  for (const [delay, pitch] of [[0, 660], [0.2, 880]]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const at = audio.currentTime + delay;
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.18);
  }
}

/** Keeps the phone awake during a session, where the browser supports it. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const hold = () => {
      if (document.hidden || stopped) return;
      navigator.wakeLock.request("screen").then((next) => {
        if (stopped) void next.release();
        else lock = next;
      }).catch(() => undefined);
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [active]);
}
