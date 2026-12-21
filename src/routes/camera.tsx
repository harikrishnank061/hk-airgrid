import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Camera as CameraIcon, RefreshCw, Check, X, Hand, Gauge, Activity } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useHandTracking, detectFrame } from "@/hooks/useHandTracking";
import { useGameStore } from "@/lib/store";

export const Route = createFileRoute("/camera")({
  head: () => ({ meta: [{ title: "Camera — HK AirGrid" }] }),
  component: CameraPage,
});

function CameraPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const navigate = useNavigate();
  const setImage = useGameStore((s) => s.setImage);
  const cameraId = useGameStore((s) => s.settings.cameraId);
  const trackingSensitivity = useGameStore((s) => s.settings.trackingSensitivity);

  const {
    result,
    ready: trackerReady,
    error: trackerError,
  } = useHandTracking(videoRef.current, streamReady && !preview, retryToken);

  // Setup camera
  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;
    setStreamReady(false);
    setError(null);
    (async () => {
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            ...(cameraId ? { deviceId: { exact: cameraId } } : { facingMode: "user" }),
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (!active) {
          videoStream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = videoStream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
            if (active) {
              setStreamReady(true);
            }
          } catch (playError: unknown) {
            if (!(playError instanceof DOMException && playError.name === "AbortError")) {
              throw playError;
            }
          }
        }
      } catch (e: unknown) {
        if (active) {
          setError(e instanceof Error ? e.message : "Unable to access camera");
        }
      }
    })();
    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraId, retryToken]);

  // Draw hand skeleton on overlay
  useEffect(() => {
    const c = overlayRef.current;
    const v = videoRef.current;
    if (!c || !v) return;
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const connections = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [5, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [9, 13],
      [13, 14],
      [14, 15],
      [15, 16],
      [13, 17],
      [17, 18],
      [18, 19],
      [19, 20],
      [0, 17],
    ];
    for (const hand of result.hands) {
      ctx.strokeStyle = "rgba(37, 99, 235, 0.85)";
      ctx.lineWidth = 3;
      for (const [a, b] of connections) {
        const la = hand.landmarks[a],
          lb = hand.landmarks[b];
        if (!la || !lb) continue;
        ctx.beginPath();
        ctx.moveTo((1 - la.x) * c.width, la.y * c.height);
        ctx.lineTo((1 - lb.x) * c.width, lb.y * c.height);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(6, 182, 212, 0.95)";
      for (const lm of hand.landmarks) {
        ctx.beginPath();
        ctx.arc((1 - lm.x) * c.width, lm.y * c.height, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [result]);

  const eligibleHands = result.hands.filter((h) => h.score >= 0.2 + trackingSensitivity * 0.7);
  const leftHand = eligibleHands.find((h) => h.handedness === "Right"); // mirrored
  const rightHand = eligibleHands.find((h) => h.handedness === "Left");
  const frame = detectFrame(leftHand?.landmarks, rightHand?.landmarks);
  const avgScore = result.hands.length
    ? Math.round((result.hands.reduce((s, h) => s + h.score, 0) / result.hands.length) * 100)
    : 0;

  function captureImage(): string | null {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c || !v.videoWidth || !v.videoHeight) return null;
    const vw = v.videoWidth,
      vh = v.videoHeight;
    let sx = (vw - Math.min(vw, vh)) / 2;
    let sy = (vh - Math.min(vw, vh)) / 2;
    let sw = Math.min(vw, vh);
    let sh = sw;
    if (frame.active && frame.rect) {
      sx = Math.max(0, frame.rect.x * vw);
      sy = Math.max(0, frame.rect.y * vh);
      sw = Math.min(vw - sx, frame.rect.w * vw);
      sh = Math.min(vh - sy, frame.rect.h * vh);
    }
    const out = 512;
    c.width = out;
    c.height = out;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.save();
    ctx.translate(out, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, sx, sy, sw, sh, 0, 0, out, out);
    ctx.restore();
    return c.toDataURL("image/jpeg", 0.92);
  }

  const autoCaptureAndGo = () => {
    const dataUrl = captureImage();
    if (!dataUrl) return;
    setImage(dataUrl);
    navigate({ to: "/play" });
  };

  const autoCaptureAndGoRef = useRef(autoCaptureAndGo);
  useEffect(() => {
    autoCaptureAndGoRef.current = autoCaptureAndGo;
  });

  useEffect(() => {
    if (!frame.active || preview) {
      setCountdown(null);
      return;
    }

    setCountdown(5);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => {
            autoCaptureAndGoRef.current();
          }, 0);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [frame.active, preview]);

  function capture() {
    const dataUrl = captureImage();
    if (dataUrl) setPreview(dataUrl);
  }

  function usePhoto() {
    if (!preview) return;
    setImage(preview);
    navigate({ to: "/play" });
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pb-12">
        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          {/* Camera */}
          <div className="glass-strong rounded-3xl p-3 sm:p-4">
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black">
              <video
                ref={videoRef}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ transform: "scaleX(-1)" }}
                muted
                playsInline
              />
              <canvas
                ref={overlayRef}
                className="absolute inset-0 h-full w-full pointer-events-none"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Frame indicator */}
              <AnimatePresence>
                {frame.active && frame.rect && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute border-2 rounded-2xl"
                    style={{
                      left: `${(1 - frame.rect.x - frame.rect.w) * 100}%`,
                      top: `${frame.rect.y * 100}%`,
                      width: `${frame.rect.w * 100}%`,
                      height: `${frame.rect.h * 100}%`,
                      borderColor: "#06B6D4",
                      boxShadow:
                        "0 0 40px rgba(6,182,212,0.6), inset 0 0 30px rgba(6,182,212,0.25)",
                    }}
                  >
                    <span className="absolute -top-8 left-0 px-2 py-1 text-xs font-semibold bg-secondary text-white rounded-full">
                      Frame Detected
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Countdown overlay */}
              <AnimatePresence>
                {countdown !== null && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute inset-0 grid place-items-center bg-black/40 backdrop-blur-[2px] z-20 pointer-events-none"
                  >
                    <div className="glass-strong rounded-full w-36 h-36 flex flex-col items-center justify-center border-2 border-primary/50 shadow-[0_0_50px_rgba(6,182,212,0.4)]">
                      <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 font-medium">
                        Capturing in
                      </span>
                      <span className="text-5xl font-bold font-display text-white mt-1.5">
                        {countdown}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Status pills */}
              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                <Pill icon={<Activity className="h-3.5 w-3.5" />} label={`${result.fps} FPS`} />
                <Pill icon={<Gauge className="h-3.5 w-3.5" />} label={`${avgScore}% conf.`} />
                <Pill
                  icon={<Hand className="h-3.5 w-3.5" />}
                  label={`${eligibleHands.length} hand${eligibleHands.length === 1 ? "" : "s"}`}
                />
              </div>

              {!frame.active && streamReady && !preview && (
                <div className="absolute inset-x-0 bottom-3 mx-auto w-fit glass rounded-full px-4 py-2 text-sm">
                  {trackerError
                    ? "Hand tracking unavailable — use Capture Photo"
                    : "Form a hand frame or capture the center"}
                </div>
              )}

              {!streamReady && !error && (
                <div className="absolute inset-0 grid place-items-center text-white/80">
                  <div className="flex items-center gap-2 text-sm">
                    <RefreshCw className="h-4 w-4 animate-spin" /> Starting camera…
                  </div>
                </div>
              )}
              {error && (
                <div className="absolute inset-0 grid place-items-center text-white px-6 text-center">
                  <div>
                    <div className="font-semibold">Camera unavailable</div>
                    <div className="text-sm text-white/70 mt-1">{error}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Action bar */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={capture}
                disabled={!streamReady || !!preview}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl px-6 py-3 inline-flex items-center gap-2 font-semibold"
              >
                <CameraIcon className="h-4 w-4" />{" "}
                {frame.active ? "Capture Frame" : "Capture Photo"}
              </button>
              {(error || trackerError) && (
                <button
                  onClick={() => setRetryToken((n) => n + 1)}
                  className="rounded-2xl border border-border px-4 py-3 font-semibold"
                >
                  Retry
                </button>
              )}
              <Link
                to="/dashboard"
                className="rounded-2xl border border-border bg-surface px-4 py-3 font-semibold text-sm hover:bg-accent"
              >
                Upload image instead
              </Link>
            </div>
          </div>

          {/* Side panel */}
          <div className="space-y-4">
            <div className="glass rounded-3xl p-5">
              <h3 className="font-semibold">Hand Status</h3>
              <div className="mt-3 space-y-2 text-sm">
                <StatusRow label="Left Hand" detected={!!leftHand} />
                <StatusRow label="Right Hand" detected={!!rightHand} />
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                  <span>Tracking Confidence</span>
                  <span>{avgScore}%</span>
                </div>
                <div className="h-2 rounded-full bg-accent overflow-hidden">
                  <motion.div
                    className="h-full"
                    animate={{ width: `${avgScore}%` }}
                    style={{ background: "var(--gradient-primary)" }}
                  />
                </div>
              </div>
            </div>

            <div className="glass rounded-3xl p-5">
              <h3 className="font-semibold">Model</h3>
              <div className="mt-2 text-sm text-muted-foreground">
                {trackerError
                  ? `Hand tracking unavailable: ${trackerError}`
                  : !streamReady
                    ? "Waiting for camera…"
                    : trackerReady
                      ? "MediaPipe Hands ready"
                      : "Loading model…"}
              </div>
            </div>

            <div
              className="rounded-3xl p-5 text-white"
              style={{ background: "var(--gradient-primary)" }}
            >
              <h3 className="font-semibold">Tip</h3>
              <p className="text-sm text-white/85 mt-1">
                Touch your thumb and index fingertips together with both hands to outline a
                rectangle.
              </p>
            </div>
          </div>
        </div>

        {/* Preview modal */}
        <AnimatePresence>
          {preview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-md grid place-items-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="glass-strong rounded-3xl p-4 max-w-lg w-full"
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-black">
                  <img src={preview} alt="capture" className="h-full w-full object-cover" />
                </div>
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => setPreview(null)}
                    className="flex-1 rounded-2xl border border-border bg-surface px-4 py-3 font-semibold hover:bg-accent inline-flex items-center justify-center gap-2"
                  >
                    <X className="h-4 w-4" /> Retake
                  </button>
                  <button
                    onClick={usePhoto}
                    className="flex-1 btn-primary rounded-2xl px-4 py-3 font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Check className="h-4 w-4" /> Use Photo
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </>
  );
}

function Pill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/85 backdrop-blur-md text-foreground shadow-sm">
      {icon} {label}
    </span>
  );
}

function StatusRow({ label, detected }: { label: string; detected: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-accent px-3 py-2">
      <span>{label}</span>
      <span
        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${detected ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
      >
        {detected ? "Detected" : "Not detected"}
      </span>
    </div>
  );
}
