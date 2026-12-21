import { useEffect, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";

export type Landmark = { x: number; y: number; z: number };
export type HandResult = {
  hands: { handedness: "Left" | "Right"; landmarks: Landmark[]; score: number }[];
  fps: number;
};

let landmarkerPromise: Promise<HandLandmarker> | null = null;

async function loadLandmarker() {
  if (landmarkerPromise) return landmarkerPromise;
  landmarkerPromise = (async () => {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm",
    );
    const options = {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        delegate: "GPU" as const,
      },
      runningMode: "VIDEO" as const,
      numHands: 2,
    };
    try {
      return await vision.HandLandmarker.createFromOptions(fileset, options);
    } catch {
      return vision.HandLandmarker.createFromOptions(fileset, {
        ...options,
        baseOptions: { ...options.baseOptions, delegate: "CPU" },
      });
    }
  })().catch((error: unknown) => {
    landmarkerPromise = null;
    throw error;
  });
  return landmarkerPromise;
}

export function useHandTracking(video: HTMLVideoElement | null, enabled: boolean, retryToken = 0) {
  const [result, setResult] = useState<HandResult>({ hands: [], fps: 0 });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const frameTimesRef = useRef<number[]>([]);

  useEffect(() => {
    if (!enabled || !video) return;
    let cancelled = false;
    setReady(false);
    setError(null);

    loadLandmarker()
      .then((lm) => {
        if (cancelled) return;
        setReady(true);
        let frameErrors = 0;
        const loop = () => {
          if (cancelled) return;
          if (video.readyState >= 2) {
            const ts = performance.now();
            if (ts - lastTimeRef.current > 30) {
              try {
                const res = lm.detectForVideo(video, ts);
                const hands = (res.landmarks || []).map((lms: Landmark[], i: number) => ({
                  handedness:
                    (res.handednesses?.[i]?.[0]?.categoryName as "Left" | "Right") || "Right",
                  landmarks: lms,
                  score: res.handednesses?.[i]?.[0]?.score || 0,
                }));
                frameTimesRef.current.push(ts);
                frameTimesRef.current = frameTimesRef.current.filter((t) => ts - t < 1000);
                setResult({ hands, fps: frameTimesRef.current.length });
                lastTimeRef.current = ts;
                frameErrors = 0;
              } catch (error) {
                frameErrors++;
                if (frameErrors >= 10) {
                  landmarkerPromise = null;
                  try {
                    lm.close();
                  } catch {
                    /* already unusable */
                  }
                  setError(error instanceof Error ? error.message : "Hand tracking stopped.");
                  setReady(false);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        loop();
      })
      .catch((error: unknown) => {
        if (!cancelled) setError(error instanceof Error ? error.message : String(error));
      });

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [video, enabled, retryToken]);

  return { result, ready, error };
}

// Helpers
export function pinchDistance(lms: Landmark[]): number {
  if (!lms || lms.length < 9) return 1;
  const a = lms[4],
    b = lms[8];
  const dx = a.x - b.x,
    dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function isPinching(lms: Landmark[], threshold = 0.06): boolean {
  return pinchDistance(lms) < threshold;
}

// Frame detection: both hands form a rectangle using thumb (4) and index (8)
export function detectFrame(
  left: Landmark[] | undefined,
  right: Landmark[] | undefined,
): { active: boolean; rect?: { x: number; y: number; w: number; h: number } } {
  if (!left || !right) return { active: false };
  const lt = left[4],
    li = left[8],
    rt = right[4],
    ri = right[8];
  if (!lt || !li || !rt || !ri) return { active: false };
  const xs = [lt.x, li.x, rt.x, ri.x];
  const ys = [lt.y, li.y, rt.y, ri.y];
  const x = Math.min(...xs);
  const x2 = Math.max(...xs);
  const y = Math.min(...ys);
  const y2 = Math.max(...ys);
  const w = x2 - x,
    h = y2 - y;
  const active = w > 0.18 && h > 0.18 && w < 0.9 && h < 0.9;
  return { active, rect: { x, y, w, h } };
}
