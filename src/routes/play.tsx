import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Hand,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Lightbulb,
  Trophy,
  Home,
  ImagePlus,
  Camera as CameraIcon,
  CameraOff,
  ArrowLeft,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Navbar } from "@/components/Navbar";
import { useGameStore, DIFFICULTY_GRID, DIFFICULTY_LABEL } from "@/lib/store";
import {
  accuracy as calcAccuracy,
  createPuzzle,
  isSolved,
  minimumSwaps,
  moveEfficiency,
  swap,
  type Tile,
} from "@/lib/puzzle";
import { useHandTracking, pinchDistance } from "@/hooks/useHandTracking";
import { playSound } from "@/lib/audio";
import { earnedAchievementIds } from "@/lib/achievements";

export const Route = createFileRoute("/play")({
  head: () => ({ meta: [{ title: "Play — HK AirGrid" }] }),
  component: PlayPage,
});

type GestureState = "open" | "pinch" | "dragging";

function PlayPage() {
  const { image, difficulty, addRecord, unlock, records, settings } = useGameStore();
  const navigate = useNavigate();
  const size = DIFFICULTY_GRID[difficulty];
  const [tiles, setTiles] = useState<Tile[]>(() => createPuzzle(size));
  const [optimalMoves, setOptimalMoves] = useState(() => minimumSwaps(tiles));
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [gestureMoves, setGestureMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [shuffling, setShuffling] = useState(true);

  // Gesture mode
  const [gestureOn, setGestureOn] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [gestureState, setGestureState] = useState<GestureState>("open");
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<boolean>(false);
  const selectedRef = useRef<number | null>(null);
  const smoothedCursorRef = useRef<{ x: number; y: number } | null>(null);
  const smoothedDistanceRef = useRef<number | null>(null);
  const lastCellRef = useRef<number>(-1);
  const finishedRef = useRef(false);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    result: handResult,
    ready: trackerReady,
    error: trackerError,
  } = useHandTracking(videoPlaying ? videoRef.current : null, gestureOn, retryToken);

  // Regenerate when difficulty changes
  useEffect(() => {
    setShuffling(true);
    const next = createPuzzle(size);
    setTiles(next);
    setOptimalMoves(minimumSwaps(next));
    finishedRef.current = false;
    setMoves(0);
    setGestureMoves(0);
    setTime(0);
    setCompleted(false);
    setSelected(null);
    const t = setTimeout(() => setShuffling(false), 700);
    return () => clearTimeout(t);
  }, [size]);

  // Timer
  useEffect(() => {
    if (paused || completed || shuffling) return;
    const id = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [paused, completed, shuffling]);

  const acc = useMemo(() => calcAccuracy(tiles), [tiles]);
  const efficiency = moveEfficiency(optimalMoves, moves);

  const finish = useCallback(() => {
    if (finishedRef.current || completed) return;
    finishedRef.current = true;
    setCompleted(true);
    confetti({ particleCount: 180, spread: 80, origin: { y: 0.6 } });
    playSound("victory");
    const record = addRecord({ difficulty, timeSec: time, moves, gestureMoves, efficiency });
    earnedAchievementIds(record, records.length + 1).forEach(unlock);
  }, [
    addRecord,
    completed,
    difficulty,
    efficiency,
    gestureMoves,
    moves,
    records.length,
    time,
    unlock,
  ]);

  useEffect(() => {
    if (!shuffling && isSolved(tiles)) finish();
  }, [tiles, shuffling, finish]);

  // Sync selected ref
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(
    () => () => {
      if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
    },
    [],
  );

  // Setup camera when gesture mode toggled on
  useEffect(() => {
    if (!gestureOn) return;
    let stream: MediaStream | null = null;
    let active = true;
    setCamError(null);
    (async () => {
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            ...(settings.cameraId
              ? { deviceId: { exact: settings.cameraId } }
              : { facingMode: "user" }),
            width: { ideal: 640 },
            height: { ideal: 480 },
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
              setVideoPlaying(true);
            }
          } catch (playError: unknown) {
            if (!(playError instanceof DOMException && playError.name === "AbortError")) {
              throw playError;
            }
          }
        }
      } catch (e: unknown) {
        if (active) {
          setCamError(e instanceof Error ? e.message : "Unable to access camera");
          setGestureOn(false);
        }
      }
    })();
    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      setVideoPlaying(false);
      setCursor(null);
      pinchRef.current = false;
    };
  }, [gestureOn, settings.cameraId, retryToken]);

  // Gesture → tile interaction
  useEffect(() => {
    if (!gestureOn) return;
    const hand = handResult.hands.find(
      (candidate) => candidate.score >= 0.2 + settings.trackingSensitivity * 0.7,
    );
    if (!hand) {
      setCursor(null);
      smoothedCursorRef.current = null;
      smoothedDistanceRef.current = null;
      if (pinchRef.current) {
        pinchRef.current = false;
        selectedRef.current = null;
        setSelected(null);
      }
      setGestureState("open");
      return;
    }

    // index fingertip (8) and thumb tip (4) landmarks
    const tip = hand.landmarks[8];
    const thumb = hand.landmarks[4];
    if (!tip || !thumb) return;

    // Use the midpoint between fingertip and thumb tip as the tracking coordinate to eliminate pinch-shift drift
    const nx = 1 - (tip.x + thumb.x) / 2;
    const ny = (tip.y + thumb.y) / 2;

    // Scale and amplify coordinates to make it easier to reach the edges of the screen
    const minX = 0.25;
    const maxX = 0.75;
    const clampedNx = Math.max(minX, Math.min(maxX, nx));
    const finalNx = (clampedNx - minX) / (maxX - minX);

    const minY = 0.3;
    const maxY = 0.7;
    const clampedNy = Math.max(minY, Math.min(maxY, ny));
    const finalNy = (clampedNy - minY) / (maxY - minY);

    const targetX = finalNx * window.innerWidth;
    const targetY = finalNy * window.innerHeight;

    let nextX = targetX;
    let nextY = targetY;

    if (smoothedCursorRef.current) {
      const alpha = 0.3; // Synchronized EMA smoothing factor matching pinch distance detection lag (0.3)
      nextX = smoothedCursorRef.current.x * (1 - alpha) + targetX * alpha;
      nextY = smoothedCursorRef.current.y * (1 - alpha) + targetY * alpha;
    }
    smoothedCursorRef.current = { x: nextX, y: nextY };
    setCursor({ x: nextX, y: nextY });

    const board = boardRef.current;
    let px = -1;
    let py = -1;
    let inside = false;
    let cellPos = -1;

    if (board) {
      const rect = board.getBoundingClientRect();
      px = nextX - rect.left;
      py = nextY - rect.top;
      inside = px >= 0 && py >= 0 && px < rect.width && py < rect.height;
      const cellW = rect.width / size;
      const cellH = rect.height / size;
      const col = Math.max(0, Math.min(size - 1, Math.floor(px / cellW)));
      const row = Math.max(0, Math.min(size - 1, Math.floor(py / cellH)));
      cellPos = row * size + col;
    }

    // Hover ticks as the finger enters a new cell position
    if (board && inside && cellPos !== lastCellRef.current) {
      lastCellRef.current = cellPos;
      if (!paused && !completed && !shuffling) {
        playSound("hover");
      }
    } else if (!inside) {
      lastCellRef.current = -1;
    }

    const rawDist = pinchDistance(hand.landmarks);
    let smoothedDist = rawDist;
    if (smoothedDistanceRef.current !== null) {
      const distAlpha = 0.3; // EMA smoothing factor for pinch distance
      smoothedDist = smoothedDistanceRef.current * (1 - distAlpha) + rawDist * distAlpha;
    }
    smoothedDistanceRef.current = smoothedDist;

    // Use a clean threshold binary state machine to eliminate pinch release lag
    const pinchOn = smoothedDist < 0.03 + settings.gestureSensitivity * 0.05;

    if (pinchOn) {
      if (!pinchRef.current) {
        pinchRef.current = true;
        if (inside && !paused && !completed && !shuffling) {
          selectedRef.current = cellPos;
          setSelected(cellPos);
          setGestureState("dragging");
          playSound("grab");
        } else {
          // Trigger click on interactive element at (nextX, nextY)
          const element = document.elementFromPoint(nextX, nextY);
          if (element) {
            let target: Element | null = element;
            while (target && target !== document.body) {
              const isClickable =
                target instanceof HTMLButtonElement ||
                (target as HTMLElement).onclick ||
                target.tagName === "BUTTON" ||
                target.getAttribute("role") === "button" ||
                target.tagName === "A" ||
                target.classList.contains("cursor-pointer");

              if (isClickable) {
                (target as HTMLElement).click();
                break;
              }
              target = target.parentElement;
            }
          }
        }
      } else {
        if (selectedRef.current !== null) {
          setGestureState("dragging");
        }
      }
    } else {
      if (pinchRef.current) {
        pinchRef.current = false;
        const sel = selectedRef.current;
        if (sel !== null) {
          if (inside && sel !== cellPos) {
            setTiles((t) => swap(t, sel, cellPos));
            setMoves((m) => m + 1);
            setGestureMoves((m) => m + 1);
            playSound("swap");
          }
          selectedRef.current = null;
          setSelected(null);
        }
      }
      setGestureState("open");
    }
  }, [
    handResult,
    gestureOn,
    paused,
    completed,
    shuffling,
    size,
    settings.trackingSensitivity,
    settings.gestureSensitivity,
  ]);

  function onTileClick(position: number) {
    if (completed || paused || shuffling) return;
    if (selected === null) {
      setSelected(position);
      playSound("grab");
      return;
    }
    if (selected === position) {
      setSelected(null);
      return;
    }
    setTiles((t) => swap(t, selected, position));
    setMoves((m) => m + 1);
    setSelected(null);
    setHint(null);
    playSound("swap");
  }

  function restart() {
    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
    setShuffling(true);
    const next = createPuzzle(size);
    setTiles(next);
    setOptimalMoves(minimumSwaps(next));
    setMoves(0);
    setGestureMoves(0);
    setTime(0);
    setCompleted(false);
    setSelected(null);
    setHint(null);
    setPaused(false);
    finishedRef.current = false;
    restartTimeoutRef.current = setTimeout(() => setShuffling(false), 600);
  }

  function showHint() {
    if (paused || completed || shuffling) return;
    const wrong = tiles.find((t) => t.current !== t.correct);
    if (!wrong) return;
    setHint(wrong.correct);
    setTimeout(() => setHint(null), 1800);
  }

  if (!image) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
          <div className="glass-strong rounded-3xl p-10">
            <ImagePlus className="h-10 w-10 mx-auto text-primary" />
            <h1 className="mt-4 text-3xl font-bold">No image yet</h1>
            <p className="mt-2 text-muted-foreground">
              Capture a photo with your camera to start a puzzle.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/camera" className="btn-primary px-5 py-3 rounded-2xl font-semibold">
                Open Camera
              </Link>
              <Link
                to="/dashboard"
                className="px-5 py-3 rounded-2xl border border-border bg-surface font-semibold hover:bg-accent"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  const draggedTile = selected !== null ? tiles.find((t) => t.current === selected) : null;

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-black select-none z-40">
      {/* Background Video */}
      {gestureOn && (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover z-0"
          style={{ transform: "scaleX(-1)" }}
          muted
          playsInline
        />
      )}

      {/* Video Placeholder / Loading state */}
      {!videoPlaying && !camError && gestureOn && (
        <div className="absolute inset-0 grid place-items-center bg-black/80 z-10 text-white/80">
          <div className="flex flex-col items-center gap-3">
            <Sparkles className="h-8 w-8 text-primary animate-spin" />
            <span className="text-sm font-medium">Initializing camera feed...</span>
          </div>
        </div>
      )}

      {(camError || trackerError) && (
        <div
          role="alert"
          className="absolute top-20 left-1/2 -translate-x-1/2 z-30 max-w-md w-[90vw] rounded-2xl bg-black/85 border border-white/20 p-3 text-center text-sm text-white"
        >
          <CameraOff className="h-4 w-4 inline mr-2" />
          {(camError || trackerError)?.trim().replace(/[.!?]+$/, "")}. Click tiles to keep playing.
          <button
            onClick={() => {
              setCamError(null);
              setRetryToken((n) => n + 1);
              setGestureOn(true);
            }}
            className="ml-3 underline font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Bar HUD */}
      <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/75 to-transparent z-10 pointer-events-none" />
      <div className="absolute top-4 inset-x-4 flex items-center justify-between z-20">
        {/* Back Button */}
        <button
          onClick={() => navigate({ to: "/camera" })}
          className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 hover:bg-black/60 text-white flex items-center justify-center transition-all hover:scale-105 shadow-md pointer-events-auto cursor-pointer animate-fade-in"
          title="Return to Camera"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        {/* Game Title */}
        <h1 className="font-bold text-base text-white tracking-widest drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] uppercase font-display select-none hidden sm:block">
          HK AirGrid
        </h1>

        {/* Metrics HUD */}
        <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs bg-black/40 backdrop-blur-md border border-white/15 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl text-white font-mono shadow-md select-none">
          <span className="text-white/70">
            <span className="hidden sm:inline">TIME</span>
            <span className="sm:hidden">T</span>:{" "}
            <span className="text-green-400 font-bold">{time}s</span>
          </span>
          <span className="text-white/20">|</span>
          <span className="text-white/70">
            <span className="hidden sm:inline">MOVES</span>
            <span className="sm:hidden">M</span>:{" "}
            <span className="text-cyan-400 font-bold">{moves}</span>
          </span>
          <span className="text-white/20">|</span>
          <span className="text-white/70">
            <span className="hidden sm:inline">PLACED</span>
            <span className="sm:hidden">P</span>:{" "}
            <span className="text-yellow-400 font-bold">{acc}%</span>
          </span>
        </div>
      </div>

      {/* Centered Board */}
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <div className="pointer-events-auto relative w-[90vw] max-w-[420px] sm:max-w-[460px] max-h-[65vh] aspect-square rounded-2xl bg-black/35 backdrop-blur-[1px] border border-white/15 p-2 shadow-[0_25px_60px_rgba(0,0,0,0.8)]">
          <div
            ref={boardRef}
            className="relative w-full h-full grid gap-1.5 rounded-xl overflow-hidden bg-transparent"
            style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, aspectRatio: "1 / 1" }}
          >
            {Array.from({ length: size * size }).map((_, position) => {
              const tile = tiles.find((t) => t.current === position)!;
              const correctRow = Math.floor(tile.id / size);
              const correctCol = tile.id % size;
              const isSelected = selected === position;
              return (
                <motion.button
                  key={tile.id}
                  type="button"
                  aria-label={`Tile ${tile.id + 1}, row ${Math.floor(position / size) + 1}, column ${(position % size) + 1}`}
                  aria-pressed={isSelected}
                  layout
                  transition={{ type: "spring", stiffness: 280, damping: 26 }}
                  whileHover={{ scale: 0.97 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onTileClick(position)}
                  className={`relative rounded-lg overflow-hidden cursor-pointer ${
                    isSelected
                      ? "ring-4 ring-secondary shadow-[0_0_30px_rgba(6,182,212,0.5)] z-10"
                      : ""
                  } ${hint === tile.id ? "ring-4 ring-warning animate-pulse" : ""} ${
                    tile.current === tile.correct ? "outline outline-1 outline-success/40" : ""
                  }`}
                  style={{
                    backgroundImage: `url(${image})`,
                    backgroundSize: `${size * 100}% ${size * 100}%`,
                    backgroundPosition:
                      size === 1
                        ? "0 0"
                        : `${(correctCol / (size - 1)) * 100}% ${(correctRow / (size - 1)) * 100}%`,
                    opacity: isSelected && gestureState === "dragging" ? 0.3 : 1,
                  }}
                />
              );
            })}
          </div>

          {shuffling && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 backdrop-blur-sm rounded-xl">
              <div className="text-sm font-medium text-white inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" /> Shuffling pieces…
              </div>
            </div>
          )}
          {paused && !shuffling && (
            <div className="absolute inset-0 grid place-items-center bg-black/65 backdrop-blur-sm rounded-xl">
              <div className="text-sm font-medium text-white">Paused</div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar HUD */}
      <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-black/75 to-transparent z-10 pointer-events-none" />
      <div className="absolute bottom-20 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 bg-black/65 backdrop-blur-md border border-white/10 px-5 py-2.5 rounded-full text-xs font-medium text-white/95 shadow-xl flex items-center gap-2 select-none pointer-events-none max-w-[85vw] sm:max-w-[450px] text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
        {!gestureOn
          ? "Click two tiles to swap. Enable gestures when ready."
          : !trackerReady
            ? "Loading hand tracking. You can click tiles meanwhile."
            : gestureState === "dragging"
              ? "Move tile to swap grid cell and release pinch"
              : "Pinch thumb & index finger to grab a tile. Move & release to swap."}
      </div>

      {/* Floating Controls (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-20 flex gap-2">
        <button
          onClick={() => {
            setCamError(null);
            setGestureOn((enabled) => !enabled);
          }}
          className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 hover:bg-black/60 text-white flex items-center justify-center"
          title={gestureOn ? "Disable gestures" : "Enable gestures"}
          aria-label={gestureOn ? "Disable gestures" : "Enable gestures"}
        >
          {gestureOn ? <Hand className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
        </button>
        <button
          onClick={restart}
          className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 hover:bg-black/60 text-white flex items-center justify-center transition-all hover:scale-105 shadow-md pointer-events-auto cursor-pointer"
          title="Restart Puzzle"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={showHint}
          className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 hover:bg-black/60 text-white flex items-center justify-center transition-all hover:scale-105 shadow-md pointer-events-auto cursor-pointer"
          title="Show Hint"
        >
          <Lightbulb className="h-4 w-4 text-warning" />
        </button>
        <button
          onClick={() => setPaused((p) => !p)}
          className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 hover:bg-black/60 text-white flex items-center justify-center transition-all hover:scale-105 shadow-md pointer-events-auto cursor-pointer"
          title={paused ? "Resume" : "Pause"}
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </div>

      {/* Reference Thumbnail (Bottom Right) */}
      <div className="absolute bottom-4 right-4 z-20 group pointer-events-auto">
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-white/15 shadow-xl bg-black/50 transition-all duration-300 group-hover:scale-105 origin-bottom-right">
          <img src={image} alt="reference" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-100 group-hover:opacity-0 transition-opacity">
            <span className="text-[10px] text-white/80 font-semibold uppercase tracking-wider bg-black/60 px-1.5 py-0.5 rounded-md select-none">
              Ref
            </span>
          </div>
        </div>
      </div>

      {/* Gesture cursor */}
      {gestureOn && cursor && (
        <div
          className="pointer-events-none fixed rounded-full border-2"
          style={{
            left: cursor.x - 18,
            top: cursor.y - 18,
            width: 36,
            height: 36,
            borderColor: gestureState === "dragging" ? "#06B6D4" : "#2563EB",
            background: gestureState === "dragging" ? "rgba(6,182,212,0.2)" : "rgba(37,99,235,0.1)",
            boxShadow: "0 0 20px rgba(37,99,235,0.5)",
            transition: "background 0.1s, border-color 0.1s",
            zIndex: 9999,
          }}
        />
      )}

      {/* Dragged tile ghost */}
      {gestureOn &&
        cursor &&
        draggedTile &&
        gestureState === "dragging" &&
        boardRef.current &&
        (() => {
          const tileSize = boardRef.current.clientWidth / size;
          const correctRow = Math.floor(draggedTile.id / size);
          const correctCol = draggedTile.id % size;
          return (
            <div
              className="pointer-events-none fixed rounded-lg shadow-2xl ring-4 ring-secondary"
              style={{
                left: cursor.x - tileSize / 2,
                top: cursor.y - tileSize / 2,
                width: tileSize,
                height: tileSize,
                backgroundImage: `url(${image})`,
                backgroundSize: `${size * 100}% ${size * 100}%`,
                backgroundPosition:
                  size === 1
                    ? "0 0"
                    : `${(correctCol / (size - 1)) * 100}% ${(correctRow / (size - 1)) * 100}%`,
                zIndex: 9998,
              }}
            />
          );
        })()}

      {/* Completion modal */}
      <AnimatePresence>
        {completed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-md grid place-items-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="glass-strong rounded-3xl p-6 sm:p-8 max-w-md w-[92vw] text-center pointer-events-auto"
            >
              <div
                className="mx-auto h-14 w-14 rounded-2xl grid place-items-center text-white"
                style={{ background: "var(--gradient-primary)" }}
              >
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-3xl font-bold">Puzzle Solved!</h2>
              <p className="mt-1 text-muted-foreground">Nice work — you're getting better.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <Mini label="Time" value={`${time}s`} />
                <Mini label="Moves" value={moves} />
                <Mini label="Move efficiency" value={`${efficiency}%`} />
                <Mini label="Difficulty" value={DIFFICULTY_LABEL[difficulty]} />
              </div>
              <div className="mt-6 flex flex-col sm:flex-row gap-2">
                <button
                  onClick={restart}
                  className="flex-1 btn-primary rounded-2xl px-4 py-3 font-semibold"
                >
                  Play Again
                </button>
                <button
                  onClick={() => navigate({ to: "/camera" })}
                  className="flex-1 rounded-2xl border border-border bg-surface px-4 py-3 font-semibold hover:bg-accent"
                >
                  New Puzzle
                </button>
                <button
                  onClick={() => navigate({ to: "/dashboard" })}
                  className="flex-1 rounded-2xl border border-border bg-surface px-4 py-3 font-semibold hover:bg-accent inline-flex items-center justify-center gap-1.5"
                >
                  <Home className="h-4 w-4" />
                  Dashboard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="hidden sm:inline text-muted-foreground">
      <span className="text-foreground font-semibold">{value}</span> {label}
    </span>
  );
}
function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-accent p-3 text-left">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold font-display mt-0.5">{value}</div>
    </div>
  );
}
function StatusRow({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-accent px-3 py-2">
      <span>{label}</span>
      <span
        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${good ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
      >
        {value}
      </span>
    </div>
  );
}
